import { jest, describe, it, expect, beforeEach } from '@jest/globals';

// Mock the service before importing the controller
const mockGetAllFeedbacks = jest.fn();
const mockGetFeedbackById = jest.fn();
const mockCreateFeedback = jest.fn();
const mockUpdateFeedback = jest.fn();

jest.unstable_mockModule('../../../../src/services/feedback/feedback.service.js', () => ({
	getAllFeedbacks: mockGetAllFeedbacks,
	getFeedbackById: mockGetFeedbackById,
	createFeedback: mockCreateFeedback,
	updateFeedback: mockUpdateFeedback,
}));

const { getAllFeedbacks, getFeedbackById, createFeedback, updateFeedback } =
	await import('../../../../src/controllers/feedback/feedback.Controller.js');

// Helper to create mock req/res
const makeRes = () => {
	const res = {};
	res.status = jest.fn().mockReturnValue(res);
	res.json = jest.fn().mockReturnValue(res);
	return res;
};

describe('feedback.controller', () => {
	let req, res;

	beforeEach(() => {
		jest.clearAllMocks();
		req = { params: {}, body: {}, user: { id: 1, role: 'user' }, file: null };
		res = makeRes();
	});

	// ─── getAllFeedbacks ────────────────────────────────────────────────────────
	describe('getAllFeedbacks', () => {
		it('200 + list of feedbacks on success', async () => {
			const data = [{ id: 1 }, { id: 2 }];
			mockGetAllFeedbacks.mockResolvedValue(data);

			await getAllFeedbacks(req, res);

			expect(res.status).toHaveBeenCalledWith(200);
			expect(res.json).toHaveBeenCalledWith(data);
		});

		it('400 + error message when the service throws', async () => {
			mockGetAllFeedbacks.mockRejectedValue(new Error('DB error'));

			await getAllFeedbacks(req, res);

			expect(res.status).toHaveBeenCalledWith(400);
			expect(res.json).toHaveBeenCalledWith({ error: 'DB error' });
		});
	});

	// ─── getFeedbackById ───────────────────────────────────────────────────────
	describe('getFeedbackById', () => {
		it('200 + feedback object when found', async () => {
			req.params.id = 'abc-123';
			const feedback = { id: 1, public_id: 'abc-123' };
			mockGetFeedbackById.mockResolvedValue(feedback);

			await getFeedbackById(req, res);

			expect(res.status).toHaveBeenCalledWith(200);
			expect(res.json).toHaveBeenCalledWith(feedback);
			expect(mockGetFeedbackById).toHaveBeenCalledWith('abc-123');
		});

		it('400 when the feedback does not exist', async () => {
			req.params.id = 'not-found';
			mockGetFeedbackById.mockRejectedValue(new Error('Feedback not found'));

			await getFeedbackById(req, res);

			expect(res.status).toHaveBeenCalledWith(400);
			expect(res.json).toHaveBeenCalledWith({ error: 'Feedback not found' });
		});
	});

	// ─── createFeedback ────────────────────────────────────────────────────────
	describe('createFeedback', () => {
		it('201 + new feedback when created successfully (no file)', async () => {
			req.body = { title: 'Hello', content: 'World' };
			const newFeedback = { id: 10, title: 'Hello', content: 'World' };
			mockCreateFeedback.mockResolvedValue(newFeedback);

			await createFeedback(req, res);

			expect(res.status).toHaveBeenCalledWith(201);
			expect(res.json).toHaveBeenCalledWith(newFeedback);
			expect(mockCreateFeedback).toHaveBeenCalledWith(1, 'Hello', 'World', null, null);
		});

		it('201 + saves the correct thumbnail path when a file is uploaded', async () => {
			req.body = { title: 'With img', content: 'Content' };
			req.file = { path: 'https://cdn.example.com/img.jpg', filename: 'img_public_id' };
			mockCreateFeedback.mockResolvedValue({ id: 11 });

			await createFeedback(req, res);

			expect(mockCreateFeedback).toHaveBeenCalledWith(
				1,
				'With img',
				'Content',
				'https://cdn.example.com/img.jpg',
				'img_public_id'
			);
			expect(res.status).toHaveBeenCalledWith(201);
		});

		it('400 when the service throws', async () => {
			mockCreateFeedback.mockRejectedValue(new Error('Validation failed'));

			await createFeedback(req, res);

			expect(res.status).toHaveBeenCalledWith(400);
			expect(res.json).toHaveBeenCalledWith({ error: 'Validation failed' });
		});
	});

	// ─── updateFeedback ────────────────────────────────────────────────────────
	describe('updateFeedback', () => {
		it('200 + updated feedback on success', async () => {
			req.params.id = '5';
			req.body = { title: 'Updated title', content: 'Updated content' };
			const updated = { id: 5, title: 'Updated title' };
			mockUpdateFeedback.mockResolvedValue(updated);

			await updateFeedback(req, res);

			expect(res.status).toHaveBeenCalledWith(200);
			expect(res.json).toHaveBeenCalledWith(updated);
		});

		it('400 when the feedback does not exist', async () => {
			req.params.id = '999';
			req.body = { title: 'X' };
			mockUpdateFeedback.mockRejectedValue(new Error('Feedback not found'));

			await updateFeedback(req, res);

			expect(res.status).toHaveBeenCalledWith(400);
			expect(res.json).toHaveBeenCalledWith({ error: 'Feedback not found' });
		});
	});
});
