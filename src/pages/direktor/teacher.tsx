import {
	Box,
	Heading,
	Input,
	Stack,
	Table,
	TableContainer,
	Tbody,
	Td,
	Text,
	Th,
	Thead,
	Tr,
} from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import DirektorLayout from 'src/layouts/direktor';
import { SimAuthProvider, useSimAuth } from 'src/student-information-management/contexts/SimAuthContext';
import { getSimApiUrl } from 'src/student-information-management/api';
import { Student } from 'src/student-information-management/types/student';

function TeacherContent() {
	const { user } = useSimAuth();
	const [students, setStudents] = useState<Student[]>([]);
	const [query, setQuery] = useState('');

	useEffect(() => {
		if (!user?.accessToken) return;
		fetch(`${getSimApiUrl()}/students`, {
			headers: { Authorization: `Bearer ${user.accessToken}` },
		})
			.then(res => res.json())
			.then(data => setStudents(Array.isArray(data) ? data : []))
			.catch(() => setStudents([]));
	}, [user]);

	const teachers = useMemo(() => {
		const map = new Map<string, { name: string; phone: string; students: number }>();
		students.forEach(student => {
			if (!student.teacherName) return;
			const key = `${student.teacherName}|${student.teacherPhone || ''}`;
			const current = map.get(key);
			map.set(key, {
				name: student.teacherName,
				phone: student.teacherPhone || '-',
				students: (current?.students || 0) + 1,
			});
		});
		return Array.from(map.values()).filter(item =>
			`${item.name} ${item.phone}`.toLowerCase().includes(query.toLowerCase()),
		);
	}, [students, query]);

	return (
		<DirektorLayout>
			<Box bg="white" border="1px" borderColor="gray.200" rounded="xl" p={6}>
				<Heading size="md">O&apos;qituvchilar</Heading>
				<Text mt={2} color="gray.600">Maktab o&apos;quvchilariga biriktirilgan o&apos;qituvchilar ro&apos;yxati</Text>
				<Text mt={2} color="gray.600">{teachers.length} ta o&apos;qituvchi</Text>

				<Stack mt={6}>
					<Input
						value={query}
						onChange={event => setQuery(event.target.value)}
						placeholder="O'qituvchi ismi yoki telefoni bo'yicha qidirish..."
						h={12}
					/>
					<TableContainer>
						<Table variant="simple">
							<Thead>
								<Tr>
									<Th>F.I.Sh</Th>
									<Th>Telefon</Th>
									<Th isNumeric>O&apos;quvchilar soni</Th>
								</Tr>
							</Thead>
							<Tbody>
								{teachers.map((teacher, index) => (
									<Tr key={`${teacher.name}-${index}`}>
										<Td fontWeight="semibold">{teacher.name}</Td>
										<Td>{teacher.phone}</Td>
										<Td isNumeric>{teacher.students}</Td>
									</Tr>
								))}
								{teachers.length === 0 && (
									<Tr>
										<Td colSpan={3} textAlign="center" color="gray.500" py={10}>
											O&apos;qituvchi topilmadi
										</Td>
									</Tr>
								)}
							</Tbody>
						</Table>
					</TableContainer>
				</Stack>
			</Box>
		</DirektorLayout>
	);
}

export default function DirektorTeacherPage() {
	return (
		<SimAuthProvider>
			<TeacherContent />
		</SimAuthProvider>
	);
}
