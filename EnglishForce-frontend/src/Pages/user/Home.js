import React, { useEffect, useState } from 'react';
import { Typography, Container, Box, Button, Chip, Stack, Paper } from '@mui/material';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import axiosInstance from '../../Api/axiosInstance';
import CourseCard from '../../Components/user/CourseCard';
import { HomeFeatures } from '../../Components/user/HomeFeatures';
import Slider from 'react-slick'; // Import Carousel
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

// Import CSS cho carousel
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import GradientTitle from '../../Components/GradientTitle';

const testimonials = [
	{
		name: 'Anna Nguyen',
		avatar: 'https://randomuser.me/api/portraits/women/44.jpg',
		feedbackKey: 'home.testimonials.feedback1',
	},
	{
		name: 'John Tran',
		avatar: 'https://randomuser.me/api/portraits/men/46.jpg',
		feedbackKey: 'home.testimonials.feedback2',
	},
	{
		name: 'Lisa Pham',
		avatar: 'https://randomuser.me/api/portraits/women/65.jpg',
		feedbackKey: 'home.testimonials.feedback3',
	},
];

const highlights = ['skills', 'exams', 'ai', 'languages'];

const HomePage = () => {
	const [courses, setCourses] = useState([]);
	const { t } = useTranslation('common');

	useEffect(() => {
		async function fetchCourses() {
			try {
				const response = await axiosInstance.get('/courses/top-rated');
				setCourses(response.data);
			} catch (error) {
				console.error('Error fetching courses:', error);
			}
		}
		fetchCourses();
	}, []);

	// Cấu hình cho carousel
	const sliderSettings = {
		dots: true,
		infinite: courses.length > 2,
		speed: 500,
		slidesToShow: 3, // Hiển thị 3 khóa học cùng lúc
		slidesToScroll: 1,
		autoplay: true,
		autoplaySpeed: 3000,
		responsive: [
			{
				breakpoint: 1024, // Khi màn hình nhỏ hơn 1024px, hiển thị 2 card
				settings: {
					slidesToShow: 2,
				},
			},
			{
				breakpoint: 600, // Khi màn hình nhỏ hơn 600px, hiển thị 1 card
				settings: {
					slidesToShow: 1,
				},
			},
		],
	};

	return (
		<div style={{ overflowX: 'hidden' }}>
			<Box
				sx={{
					minHeight: { xs: '85vh', md: '100vh' }, // full viewport height on desktop
					width: '100%',
					position: 'relative',
					backgroundImage: `url('background.jpg')`,
					// backgroundImage: `url('https://i.pinimg.com/736x/ab/68/f6/ab68f66366b2582b000aedd27f20ed70.jpg')`,
					backgroundSize: 'cover',
					backgroundPosition: 'center',
					backgroundRepeat: 'no-repeat',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					color: 'white',
				}}
			>
				{/* Overlay đen mờ */}
				<Box
					sx={{
						position: 'absolute',
						inset: 0,
						background: 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(13,27,62,0.7) 100%)',
						zIndex: 1,
					}}
				/>

				{/* Nội dung hero */}
				<Container
					maxWidth="md"
					sx={{
						position: 'relative',
						zIndex: 2,
						textAlign: 'center',
						px: 3,
					}}
				>
					<Chip
						icon={<RocketLaunchIcon sx={{ color: '#90caf9 !important' }} />}
						label={t('home.hero.badge')}
						sx={{
							mb: 3,
							color: 'white',
							fontWeight: 600,
							bgcolor: 'rgba(255,255,255,0.12)',
							border: '1px solid rgba(255,255,255,0.3)',
							backdropFilter: 'blur(6px)',
						}}
					/>
					<Typography
						variant="h2"
						fontWeight={800}
						gutterBottom
						sx={{ textShadow: '0 0 10px #1976d2', fontSize: { xs: '2.2rem', md: '3.75rem' } }}
					>
						{t('common.welcome')}
					</Typography>
					<Typography variant="h6" sx={{ maxWidth: 700, mx: 'auto', mb: 4, opacity: 0.92 }}>
						{t('common.description')}
					</Typography>
					<Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
						<Button
							component={Link}
							to="/programs"
							variant="contained"
							size="large"
							sx={{
								px: 5,
								py: 1.5,
								fontWeight: 700,
								fontSize: '1.1rem',
								background: 'linear-gradient(to right, #1976d2, #64b5f6)',
								boxShadow: '0 0 15px #1976d2',
								transition: 'transform 0.2s',
								'&:hover': {
									background: 'linear-gradient(to right, #1565c0, #2196f3)',
									transform: 'translateY(-2px)',
								},
							}}
						>
							{t('home.hero.primaryCta')}
						</Button>
						<Button
							component={Link}
							to="/courses"
							variant="outlined"
							size="large"
							sx={{
								px: 5,
								py: 1.5,
								fontWeight: 700,
								fontSize: '1.1rem',
								color: 'white',
								borderColor: 'rgba(255,255,255,0.6)',
								'&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' },
							}}
						>
							{t('home.hero.secondaryCta')}
						</Button>
					</Stack>
				</Container>
			</Box>

			{/* Highlights strip overlapping the hero */}
			<Container sx={{ position: 'relative', zIndex: 3, mt: { xs: -4, md: -6 } }}>
				<Paper
					elevation={6}
					sx={{
						borderRadius: 3,
						py: 3,
						px: 2,
						display: 'grid',
						gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
						gap: 2,
						textAlign: 'center',
					}}
				>
					{highlights.map(key => (
						<Box key={key}>
							<Typography
								variant="h4"
								fontWeight={800}
								sx={{
									background: 'linear-gradient(to right, #1976d2, #7e57c2)',
									WebkitBackgroundClip: 'text',
									WebkitTextFillColor: 'transparent',
								}}
							>
								{t(`home.highlights.${key}Value`)}
							</Typography>
							<Typography variant="body2" color="text.secondary">
								{t(`home.highlights.${key}`)}
							</Typography>
						</Box>
					))}
				</Paper>
			</Container>

			<HomeFeatures />

			{/* Courses Carousel Section */}
			<Container sx={{ py: 6 }}>
				<GradientTitle>{t('home.courses.title')}</GradientTitle>
				{courses.length > 0 ? (
					<Slider {...sliderSettings}>
						{courses.map((course, index) => (
							<Box key={index} sx={{ px: 2, height: 400 }}>
								<CourseCard course={course} />
							</Box>
						))}
					</Slider>
				) : (
					<Typography variant="body1" color="textSecondary">
						{t('home.courses.empty')}
					</Typography>
				)}
				<Box textAlign="center" mt={7}>
					<Button
						component={Link}
						to="/courses"
						variant="contained"
						size="large"
						endIcon={<ArrowForwardIcon className="arrow" />}
						sx={{
							px: 5,
							py: 1.4,
							borderRadius: 999,
							textTransform: 'none',
							fontWeight: 700,
							fontSize: '1rem',
							color: 'white',
							background: 'linear-gradient(to right, #1976d2, #7e57c2)',
							boxShadow: '0 6px 20px rgba(25, 118, 210, 0.35)',
							transition: 'transform 0.2s, box-shadow 0.2s',
							'& .arrow': { transition: 'transform 0.2s' },
							'&:hover': {
								background: 'linear-gradient(to right, #1565c0, #6a45b5)',
								boxShadow: '0 10px 26px rgba(25, 118, 210, 0.45)',
								transform: 'translateY(-2px)',
								'& .arrow': { transform: 'translateX(4px)' },
							},
						}}
					>
						{t('home.courses.viewAll')}
					</Button>
				</Box>
			</Container>

			<Container sx={{ py: 6 }}>
				<GradientTitle>{t('home.testimonials.title')}</GradientTitle>
				<Slider {...sliderSettings}>
					{testimonials.map((item, idx) => (
						<Box key={idx} sx={{ px: 2 }}>
							<Box
								sx={{
									borderRadius: 3,
									boxShadow: 3,
									p: 3,
									textAlign: 'center',
									bgcolor: 'background.paper',
									borderTop: '3px solid #1976d2',
									borderBottom: '3px solid #1976d2',
									height: '100%',
									transition: 'transform 0.3s',
									'&:hover': { transform: 'translateY(-4px)' },
								}}
							>
								<Box
									sx={{
										display: 'flex',
										justifyContent: 'center',
										mb: 2,
									}}
								>
									<img
										src={item.avatar}
										alt={item.name}
										style={{
											width: 80,
											height: 80,
											borderRadius: '50%',
											objectFit: 'cover',
										}}
									/>
								</Box>
								<Typography variant="body1" sx={{ fontStyle: 'italic', mb: 2 }}>
									"{t(item.feedbackKey)}"
								</Typography>
								<Typography variant="subtitle1" fontWeight={600}>
									— {item.name}
								</Typography>
							</Box>
						</Box>
					))}
				</Slider>
			</Container>
		</div>
	);
};

export default HomePage;
