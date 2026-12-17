import {
	Box,
	Flex,
	Grid,
	Heading,
	Progress,
	SimpleGrid,
	Stat,
	StatLabel,
	StatNumber,
	Text,
} from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { AiOutlineTeam, AiOutlineHome, AiOutlineBook, AiOutlineCalendar } from 'react-icons/ai';
import DirektorLayout from 'src/layouts/direktor';
import { SimAuthProvider, useSimAuth } from 'src/student-information-management/contexts/SimAuthContext';
import { getSimApiUrl } from 'src/student-information-management/api';
import { Student } from 'src/student-information-management/types/student';

function DashboardContent() {
	const { user } = useSimAuth();
	const [students, setStudents] = useState<Student[]>([]);

	useEffect(() => {
		if (!user?.accessToken) return;
		fetch(`${getSimApiUrl()}/students`, {
			headers: { Authorization: `Bearer ${user.accessToken}` },
		})
			.then(res => res.json())
			.then(data => setStudents(Array.isArray(data) ? data : []))
			.catch(() => setStudents([]));
	}, [user]);

	const stats = useMemo(() => ({
		total: students.length,
		uyda: students.filter(s => s.educationType === 'uyda').length,
		inklyuziv: students.filter(s => s.educationType === 'inklyuziv').length,
		year: students.filter(s => s.academicYear === '2026-2027').length,
	}), [students]);

	const cards = [
		{ label: "Jami o'quvchilar", value: stats.total, icon: AiOutlineTeam, color: 'blue' },
		{ label: "Uyda ta'lim", value: stats.uyda, icon: AiOutlineHome, color: 'purple' },
		{ label: "Inklyuziv ta'lim", value: stats.inklyuziv, icon: AiOutlineBook, color: 'green' },
		{ label: 'Joriy yil', value: stats.year, icon: AiOutlineCalendar, color: 'orange' },
	];

	return (
		<DirektorLayout>
			<Box bg="white" border="1px" borderColor="gray.200" rounded="xl" p={6} mb={6}>
				<Heading size="md">Dashboard</Heading>
				<Text mt={2} color="gray.600">Maktabingiz bo'yicha o'quvchilar statistikasi</Text>
				<Text mt={2} color="gray.600">
					<Box as="span" display="inline-block" w={2} h={2} mr={2} rounded="full" bg="blue.500" />
					{stats.total} ta o'quvchi ro'yxatda
				</Text>
			</Box>

			<SimpleGrid columns={{ base: 1, sm: 2, xl: 4 }} spacing={5} mb={6}>
				{cards.map(card => (
					<Box key={card.label} bg="white" border="1px" borderColor="gray.200" rounded="xl" p={5}>
						<Flex justify="space-between" align="start">
							<Stat>
								<StatLabel color="gray.500">{card.label}</StatLabel>
								<StatNumber mt={2} fontSize="4xl" color={`${card.color}.600`}>
									{card.value}
								</StatNumber>
							</Stat>
							<Flex w={12} h={12} rounded="xl" bg={`${card.color}.600`} color="white" align="center" justify="center">
								<card.icon size={24} />
							</Flex>
						</Flex>
					</Box>
				))}
			</SimpleGrid>

			<Box bg="white" border="1px" borderColor="gray.200" rounded="xl" p={6}>
				<Flex align="center" mb={5}>
					<Flex w={10} h={10} rounded="lg" bg="blue.600" color="white" align="center" justify="center" mr={3}>
						<AiOutlineCalendar />
					</Flex>
					<Box>
						<Heading size="sm">O'quv yillari bo'yicha taqsimot</Heading>
						<Text fontSize="sm" color="gray.500">2026-2027 o'quv yili kesimida</Text>
					</Box>
				</Flex>
				<Grid gap={4}>
					<Flex justify="space-between">
						<Text fontWeight="semibold">2026-2027</Text>
						<Text px={3} py={1} rounded="full" bg="blue.50" color="blue.700" fontWeight="bold">
							{stats.year} ta
						</Text>
					</Flex>
					<Progress value={stats.total ? (stats.year / stats.total) * 100 : 0} colorScheme="blue" rounded="full" h={3} />
				</Grid>
			</Box>
		</DirektorLayout>
	);
}

export default function DirektorDashboardPage() {
	return (
		<SimAuthProvider>
			<DashboardContent />
		</SimAuthProvider>
	);
}
