import {
	Alert,
	AlertIcon,
	Badge,
	Box,
	Card,
	CardBody,
	Heading,
	Input,
	Progress,
	SimpleGrid,
	Spinner,
	Table,
	TableContainer,
	Tbody,
	Td,
	Th,
	Thead,
	Tr,
	Text,
	VStack,
} from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { SimDirectorSummary, SimStatistics, SimStudentSummary } from 'src/interfaces/sim-statistics.interface';
import { AdminService } from 'src/services/admin.service';
import { regions } from 'src/student-information-management/data/uzbekistan-regions';

type StatisticsView = 'overview' | 'students' | 'directors';

interface SimStatisticsPageProps {
	view: StatisticsView;
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string }) {
	return (
		<Card borderTopWidth="4px" borderTopColor={color} shadow="sm">
			<CardBody>
				<Text color="gray.500" fontSize="sm" fontWeight="medium">{label}</Text>
				<Heading size="lg" mt={2}>{value.toLocaleString()}</Heading>
			</CardBody>
		</Card>
	);
}

export default function SimStatisticsPageComponent({ view }: SimStatisticsPageProps) {
	const [statistics, setStatistics] = useState<SimStatistics | null>(null);
	const [students, setStudents] = useState<SimStudentSummary[]>([]);
	const [directors, setDirectors] = useState<SimDirectorSummary[]>([]);
	const [search, setSearch] = useState('');
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState('');

	useEffect(() => {
		let cancelled = false;
		setIsLoading(true);
		setError('');

		const request = view === 'overview'
			? AdminService.getSimStatistics().then(data => {
				if (!cancelled) setStatistics(data);
			})
			: view === 'students'
				? Promise.all([AdminService.getSimStatistics(), AdminService.getSimStudents()]).then(([summary, data]) => {
					if (!cancelled) {
						setStatistics(summary);
						setStudents(data);
					}
				})
				: Promise.all([AdminService.getSimStatistics(), AdminService.getSimDirektors()]).then(([summary, data]) => {
					if (!cancelled) {
						setStatistics(summary);
						setDirectors(data);
					}
				});

		request
			.catch((requestError: unknown) => {
				if (cancelled) return;
				const message = requestError instanceof Error ? requestError.message : 'Ma’lumotlarni yuklashda xatolik';
				setError(message);
			})
			.finally(() => {
				if (!cancelled) setIsLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [view]);

	const filteredStudents = useMemo(() => {
		const query = search.trim().toLocaleLowerCase();
		if (!query) return students;
		return students.filter(student =>
			[
				student.fullName,
				student.schoolName,
				student.class,
				student.region,
				student.districtOrCity,
			].some(value => value?.toLocaleLowerCase().includes(query)),
		);
	}, [students, search]);

	const filteredDirectors = useMemo(() => {
		const query = search.trim().toLocaleLowerCase();
		if (!query) return directors;
		return directors.filter(director =>
			[
				director.fullName,
				director.email,
				director.schoolName,
				director.region,
				director.districtOrCity,
				director.phone,
			].some(value => value?.toLocaleLowerCase().includes(query)),
		);
	}, [directors, search]);

	const title = view === 'overview'
		? 'Direktor statistikasi — umumiy'
		: view === 'students'
			? 'O‘quvchilar statistikasi'
			: 'Direktor statistikasi';

	if (isLoading) {
		return <Box py={16} textAlign="center"><Spinner size="xl" color="blue.500" /></Box>;
	}

	return (
		<VStack align="stretch" spacing={6} py={6}>
			<Box>
				<Heading size="lg" color="gray.800">{title}</Heading>
				<Text mt={2} color="gray.500">
					Inklyuziv ta’lim tizimi bo‘yicha umumiy ma’lumotlar
				</Text>
			</Box>

			{error && (
				<Alert status="error" borderRadius="lg">
					<AlertIcon />
					{error}
				</Alert>
			)}

			{view === 'overview' && statistics && (
				<>
					<SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} spacing={4}>
						<SummaryCard label="Jami o‘quvchilar" value={statistics.studentCount} color="blue.500" />
						<SummaryCard label="Jami direktorlar" value={statistics.directorCount} color="purple.500" />
						<SummaryCard
							label="Uyda ta’lim"
							value={statistics.studentsByEducationType.find(item => item.name === 'uyda')?.count || 0}
							color="pink.500"
						/>
						<SummaryCard
							label="Inklyuziv ta’lim"
							value={statistics.studentsByEducationType.find(item => item.name === 'inklyuziv')?.count || 0}
							color="green.500"
						/>
					</SimpleGrid>

					<Card shadow="sm">
						<CardBody>
							<Heading size="md" mb={1}>Hududlar bo‘yicha o‘quvchilar</Heading>
							<Text fontSize="sm" color="gray.500" mb={6}>Viloyat va shaharlar kesimida</Text>
							<VStack align="stretch" spacing={4}>
								{regions.map((region, index) => {
									const count = statistics.studentsByRegion.find(item => item.name === region.name)?.count || 0;
									const percent = statistics.studentCount ? count / statistics.studentCount * 100 : 0;
									return (
										<Box key={region.id}>
											<Box display="flex" justifyContent="space-between" mb={1}>
												<Text fontWeight="semibold">{region.name}</Text>
												<Badge colorScheme={index % 2 ? 'purple' : 'blue'} borderRadius="full" px={2}>
													{count} ta
												</Badge>
											</Box>
											<Progress value={percent} colorScheme={index % 2 ? 'purple' : 'blue'} borderRadius="full" size="sm" />
											<Text mt={1} fontSize="xs" color="gray.500">Jami: {percent.toFixed(1)}%</Text>
										</Box>
									);
								})}
							</VStack>
						</CardBody>
					</Card>
					<Card shadow="sm">
						<CardBody>
							<Heading size="md" mb={4}>Direktorlar hududlar bo‘yicha</Heading>
							<SimpleGrid columns={{ base: 1, sm: 2, xl: 3 }} spacing={3}>
								{[...statistics.directorsByRegion]
									.sort((a, b) => b.count - a.count)
									.map(region => (
										<Box key={region.name} p={4} borderWidth="1px" borderColor="gray.100" borderRadius="lg">
											<Text color="gray.600">{region.name}</Text>
											<Heading size="md" mt={2}>{region.count} ta</Heading>
										</Box>
									))}
							</SimpleGrid>
						</CardBody>
					</Card>
				</>
			)}

			{view === 'students' && (
				<>
					<SimpleGrid columns={{ base: 1, sm: 3 }} spacing={4}>
						<SummaryCard label="Jami o‘quvchilar" value={statistics?.studentCount ?? students.length} color="blue.500" />
						<SummaryCard
							label="Uyda ta’lim"
							value={statistics?.studentsByEducationType.find(item => item.name === 'uyda')?.count ?? 0}
							color="pink.500"
						/>
						<SummaryCard
							label="Inklyuziv ta’lim"
							value={statistics?.studentsByEducationType.find(item => item.name === 'inklyuziv')?.count ?? 0}
							color="green.500"
						/>
					</SimpleGrid>
					<Card shadow="sm">
						<CardBody>
							<Input
								value={search}
								onChange={event => setSearch(event.target.value)}
								placeholder="O‘quvchi, maktab, sinf yoki hudud bo‘yicha qidirish"
								mb={4}
							/>
							<TableContainer>
								<Table variant="simple" size="sm">
									<Thead><Tr>
										<Th>F.I.Sh</Th><Th>Sinf</Th><Th>Maktab</Th><Th>Ta’lim turi</Th>
										<Th>O‘quv yili</Th><Th>Viloyat</Th><Th>Tuman/Shahar</Th>
									</Tr></Thead>
									<Tbody>
										{filteredStudents.map(student => (
											<Tr key={student.id}>
												<Td fontWeight="semibold">{student.fullName}</Td>
												<Td>{student.class}</Td><Td>{student.schoolName}</Td>
												<Td><Badge colorScheme={student.educationType === 'uyda' ? 'purple' : 'green'}>
													{student.educationType === 'uyda' ? 'Uyda' : 'Inklyuziv'}
												</Badge></Td>
												<Td>{student.academicYear}</Td><Td>{student.region || '—'}</Td>
												<Td>{student.districtOrCity || '—'}</Td>
											</Tr>
										))}
									</Tbody>
								</Table>
							</TableContainer>
							{filteredStudents.length === 0 && <Text py={8} textAlign="center" color="gray.500">O‘quvchilar topilmadi</Text>}
							{students.length >= 5000 && <Text mt={3} fontSize="sm" color="gray.500">Ro‘yxatda dastlabki 5000 ta yozuv ko‘rsatilmoqda.</Text>}
						</CardBody>
					</Card>
				</>
			)}

			{view === 'directors' && (
				<>
					<SummaryCard label="Jami direktorlar" value={statistics?.directorCount ?? directors.length} color="purple.500" />
					<Card shadow="sm">
						<CardBody>
							<Input
								value={search}
								onChange={event => setSearch(event.target.value)}
								placeholder="Direktor, email, maktab yoki hudud bo‘yicha qidirish"
								mb={4}
							/>
							<TableContainer>
								<Table variant="simple" size="sm">
									<Thead><Tr>
										<Th>F.I.Sh</Th><Th>Email</Th><Th>Maktab</Th><Th>Viloyat</Th>
										<Th>Tuman/Shahar</Th><Th>Telefon</Th>
									</Tr></Thead>
									<Tbody>
										{filteredDirectors.map(director => (
											<Tr key={director.id}>
												<Td fontWeight="semibold">{director.fullName || 'OneID orqali kirmagan'}</Td>
												<Td>{director.email}</Td><Td>{director.schoolName || '—'}</Td>
												<Td>{director.region || '—'}</Td><Td>{director.districtOrCity || '—'}</Td>
												<Td>{director.phone || '—'}</Td>
											</Tr>
										))}
									</Tbody>
								</Table>
							</TableContainer>
							{filteredDirectors.length === 0 && <Text py={8} textAlign="center" color="gray.500">Direktorlar topilmadi</Text>}
							{directors.length >= 5000 && <Text mt={3} fontSize="sm" color="gray.500">Ro‘yxatda dastlabki 5000 ta yozuv ko‘rsatilmoqda.</Text>}
						</CardBody>
					</Card>
				</>
			)}
		</VStack>
	);
}
