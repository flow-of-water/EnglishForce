import { jest, describe, it, expect, beforeEach } from '@jest/globals';

// Mocks must be declared BEFORE the dynamic import
const mockFindAll = jest.fn();
const mockFindOne = jest.fn();
const mockCreate = jest.fn();

jest.unstable_mockModule('../../../../src/sequelize/models/index.js', () => ({
	default: {
		Feedback: {
			findAll: mockFindAll,
			findOne: mockFindOne,
			create: mockCreate,
		},
		FeedbackReply: {},
		User: {},
		sequelize: {
			literal: jest.fn(sql => sql),
		},
	},
}));

// Import the service AFTER the module has been mocked
const { getAllFeedbacks, getFeedbackById, createFeedback, updateFeedback } =
	await import('../../../../src/services/feedback/feedback.service.js');

describe('feedback.service', () => {
	beforeEach(() => jest.clearAllMocks());

	// ─── getAllFeedbacks ────────────────────────────────────────────────────────
	describe('getAllFeedbacks', () => {
		it('returns the list of feedbacks from the DB', async () => {
			const fakeData = [
				{ id: 1, title: 'A' },
				{ id: 2, title: 'B' },
			];
			mockFindAll.mockResolvedValue(fakeData);

			const result = await getAllFeedbacks();

			expect(result).toEqual(fakeData);
			expect(mockFindAll).toHaveBeenCalledTimes(1);
		});

		it('returns an empty array when the DB has no records', async () => {
			mockFindAll.mockResolvedValue([]);
			const result = await getAllFeedbacks();
			expect(result).toEqual([]);
		});

		it('throws when the DB fails', async () => {
			mockFindAll.mockRejectedValue(new Error('DB connection failed'));
			await expect(getAllFeedbacks()).rejects.toThrow('DB connection failed');
		});
	});

	// ─── getFeedbackById ───────────────────────────────────────────────────────
	describe('getFeedbackById', () => {
		it('returns the feedback when found by publicId', async () => {
			const feedback = { id: 1, public_id: 'abc-123', title: 'Test' };
			mockFindOne.mockResolvedValue(feedback);

			const result = await getFeedbackById('abc-123');

			expect(result).toEqual(feedback);
			expect(mockFindOne).toHaveBeenCalledWith(expect.objectContaining({ where: { public_id: 'abc-123' } }));
		});

		it('throws "Feedback not found" when nothing matches', async () => {
			mockFindOne.mockResolvedValue(null);
			await expect(getFeedbackById('nonexistent')).rejects.toThrow('Feedback not found');
		});
	});

	// ─── createFeedback ────────────────────────────────────────────────────────
	describe('createFeedback', () => {
		it('creates a new feedback and returns the created record', async () => {
			const newFeedback = { id: 10, user_id: 1, title: 'Hello', content: 'World' };
			mockCreate.mockResolvedValue(newFeedback);

			const result = await createFeedback(1, 'Hello', 'World', null, null);

			expect(result).toEqual(newFeedback);
			expect(mockCreate).toHaveBeenCalledWith(
				expect.objectContaining({ user_id: 1, title: 'Hello', content: 'World' })
			);
		});

		it('throws when the DB create fails', async () => {
			mockCreate.mockRejectedValue(new Error('Insert failed'));
			await expect(createFeedback(1, 'T', 'C', null, null)).rejects.toThrow('Insert failed');
		});
	});

	// ─── updateFeedback ────────────────────────────────────────────────────────
	describe('updateFeedback', () => {
		it('updates the feedback successfully', async () => {
			const mockUpdate = jest.fn().mockResolvedValue(true);
			const existingFeedback = {
				id: 1,
				title: 'Old title',
				update: mockUpdate,
			};
			mockFindOne.mockResolvedValue(existingFeedback);

			const result = await updateFeedback(1, { title: 'New title' });

			expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ title: 'New title' }));
			expect(result).toBe(existingFeedback);
		});

		it('only updates the fields that were passed in (partial update)', async () => {
			const mockUpdate = jest.fn().mockResolvedValue(true);
			mockFindOne.mockResolvedValue({ id: 1, update: mockUpdate });

			await updateFeedback(1, { title: 'New title' });

			const calledWith = mockUpdate.mock.calls[0][0];
			expect(calledWith).toHaveProperty('title', 'New title');
			expect(calledWith).not.toHaveProperty('content');
			expect(calledWith).not.toHaveProperty('thumbnail');
		});

		it('throws "Feedback not found" when the id does not exist', async () => {
			mockFindOne.mockResolvedValue(null);
			await expect(updateFeedback(999, { title: 'X' })).rejects.toThrow('Feedback not found');
		});
	});
});
