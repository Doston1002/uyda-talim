import {
	Box,
	Button,
	FormControl,
	FormLabel,
	Heading,
	Input,
	InputGroup,
	InputLeftElement,
	Modal,
	ModalBody,
	ModalCloseButton,
	ModalContent,
	ModalFooter,
	ModalHeader,
	ModalOverlay,
	Select,
	SimpleGrid,
	Table,
	TableContainer,
	Tbody,
	Td,
	Text,
	Th,
	Thead,
	Tr,
	useDisclosure,
	useToast,
} from '@chakra-ui/react';
import { useEffect, useMemo, useState } from 'react';
import { AiOutlineSearch, AiOutlinePlus, AiOutlineEye, AiOutlineDelete } from 'react-icons/ai';
import DirektorLayout from 'src/layouts/direktor';
import { SimAuthProvider, useSimAuth } from 'src/student-information-management/contexts/SimAuthContext';
import { getSimApiUrl } from 'src/student-information-management/api';
import { Student } from 'src/student-information-management/types/student';

const emptyForm = {
	fullName: '',
	birthDate: '',
	class: '',
	educationType: '' as '' | 'uyda' | 'inklyuziv',
	phone: '',
	address: '',
	academicYear: '2026-2027',
	teacherName: '',
	teacherPhone: '',
};

function StudentContent() {
	const { user } = useSimAuth();
	const toast = useToast();
	const { isOpen, onOpen, onClose } = useDisclosure();
	const [students, setStudents] = useState<Student[]>([]);
	const [query, setQuery] = useState('');
	const [form, setForm] = useState(emptyForm);
	const [selected, setSelected] = useState<Student | null>(null);

	const loadStudents = () => {
		if (!user?.accessToken) return;
		fetch(`${getSimApiUrl()}/students`, {
			headers: { Authorization: `Bearer ${user.accessToken}` },
		})
			.then(res => res.json())
			.then(data => setStudents(Array.isArray(data) ? data : []))
			.catch(() => setStudents([]));
	};

	useEffect(loadStudents, [user]);

	const filtered = useMemo(() => students.filter(student =>
		`${student.fullName} ${student.class} ${student.schoolName}`
			.toLowerCase()
			.includes(query.toLowerCase()),
	), [students, query]);

	const handleSubmit = async () => {
		if (!form.fullName || !form.birthDate || !form.class || !form.educationType || !form.phone || !form.address) {
			toast({ title: 'Majburiy maydonlarni to‘ldiring', status: 'error', duration: 3000, isClosable: true });
			return;
		}

		const body = new FormData();
		Object.entries(form).forEach(([key, value]) => body.append(key, value));
		body.append('createdBy', user?.email || '');

		const response = await fetch(`${getSimApiUrl()}/students/upload`, {
			method: 'POST',
			headers: user?.accessToken ? { Authorization: `Bearer ${user.accessToken}` } : {},
			body,
		});
		if (!response.ok) {
			const error = await response.json().catch(() => ({ message: "O'quvchini qo'shishda xatolik" }));
			toast({ title: error.message, status: 'error', duration: 3000, isClosable: true });
			return;
		}
		toast({ title: "O'quvchi qo'shildi", status: 'success', duration: 3000, isClosable: true });
		setForm(emptyForm);
		onClose();
		loadStudents();
	};

	const handleDelete = async (student: Student) => {
		if (!window.confirm(`${student.fullName} o'chirilsinmi?`)) return;
		const response = await fetch(`${getSimApiUrl()}/students/${student.id}`, {
			method: 'DELETE',
			headers: user?.accessToken ? { Authorization: `Bearer ${user.accessToken}` } : {},
		});
		if (!response.ok) {
			toast({ title: "O'chirishda xatolik", status: 'error', duration: 3000, isClosable: true });
			return;
		}
		toast({ title: "O'quvchi o'chirildi", status: 'success', duration: 3000, isClosable: true });
		loadStudents();
	};

	return (
		<DirektorLayout>
			<Box bg="white" border="1px" borderColor="gray.200" rounded="xl" p={6}>
				<Heading size="md">O&apos;quvchilar ro&apos;yxati</Heading>
				<Text mt={2} color="gray.600">Maktabingiz bo&apos;yicha o&apos;quvchilar</Text>
				<Text mt={2} color="gray.600">{filtered.length} ta o&apos;quvchi topildi</Text>

				<FlexControls
					query={query}
					setQuery={setQuery}
					onAdd={onOpen}
				/>

				<TableContainer mt={5}>
					<Table variant="simple">
						<Thead>
							<Tr>
								<Th>F.I.Sh</Th>
								<Th>Sinf</Th>
								<Th>Maktab</Th>
								<Th>Ta&apos;lim turi</Th>
								<Th>O&apos;quv yili</Th>
								<Th>Amallar</Th>
							</Tr>
						</Thead>
						<Tbody>
							{filtered.map(student => (
								<Tr key={student.id}>
									<Td fontWeight="semibold">{student.fullName}</Td>
									<Td>{student.class}</Td>
									<Td>{student.schoolName}</Td>
									<Td>
										<Text
											as="span"
											px={3}
											py={1}
											rounded="full"
											bg={student.educationType === 'inklyuziv' ? 'purple.100' : 'green.100'}
											color={student.educationType === 'inklyuziv' ? 'purple.700' : 'green.700'}
											fontWeight="semibold"
											fontSize="sm"
										>
											{student.educationType === 'inklyuziv' ? 'Inklyuziv' : 'Uyda'}
										</Text>
									</Td>
									<Td>{student.academicYear}</Td>
									<Td>
										<Button size="sm" mr={2} leftIcon={<AiOutlineEye />} onClick={() => setSelected(student)}>
											Ko'rish
										</Button>
										<Button
											size="sm"
											colorScheme="red"
											variant="ghost"
											aria-label="O'chirish"
											leftIcon={<AiOutlineDelete />}
											onClick={() => handleDelete(student)}
										/>
									</Td>
								</Tr>
							))}
							{filtered.length === 0 && (
								<Tr>
									<Td colSpan={6} textAlign="center" color="gray.500" py={10}>
										O'quvchi topilmadi
									</Td>
								</Tr>
							)}
						</Tbody>
					</Table>
				</TableContainer>
			</Box>

			<Modal isOpen={isOpen} onClose={onClose} size="xl" isCentered>
				<ModalOverlay />
				<ModalContent>
					<ModalHeader>Yangi o&apos;quvchi qo&apos;shish</ModalHeader>
					<ModalCloseButton />
					<ModalBody>
						<SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
							<FormControl isRequired>
								<FormLabel>F.I.Sh</FormLabel>
								<Input value={form.fullName} onChange={e => setForm(prev => ({ ...prev, fullName: e.target.value }))} />
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Ta&apos;lim turi</FormLabel>
								<Select value={form.educationType} onChange={e => setForm(prev => ({ ...prev, educationType: e.target.value as 'uyda' | 'inklyuziv' }))}>
									<option value="">Tanlang</option>
									<option value="uyda">Uyda ta&apos;lim</option>
									<option value="inklyuziv">Inklyuziv ta&apos;lim</option>
								</Select>
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Tug&apos;ilgan sana</FormLabel>
								<Input type="date" value={form.birthDate} onChange={e => setForm(prev => ({ ...prev, birthDate: e.target.value }))} />
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Sinf</FormLabel>
								<Select value={form.class} onChange={e => setForm(prev => ({ ...prev, class: e.target.value }))}>
									<option value="">Tanlang</option>
									{[1,2,3,4,5,6,7,8,9,10,11].map(value => <option key={value}>{value}-sinf</option>)}
								</Select>
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Telefon</FormLabel>
								<Input value={form.phone} onChange={e => setForm(prev => ({ ...prev, phone: e.target.value }))} placeholder="+998 90 123 45 67" />
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Manzil</FormLabel>
								<Input value={form.address} onChange={e => setForm(prev => ({ ...prev, address: e.target.value }))} />
							</FormControl>
							<FormControl>
								<FormLabel>O&apos;qituvchi ismi</FormLabel>
								<Input value={form.teacherName} onChange={e => setForm(prev => ({ ...prev, teacherName: e.target.value }))} />
							</FormControl>
							<FormControl>
								<FormLabel>O&apos;qituvchi telefoni</FormLabel>
								<Input value={form.teacherPhone} onChange={e => setForm(prev => ({ ...prev, teacherPhone: e.target.value }))} />
							</FormControl>
						</SimpleGrid>
					</ModalBody>
					<ModalFooter>
						<Button mr={3} variant="ghost" onClick={onClose}>Bekor qilish</Button>
						<Button colorScheme="blue" onClick={handleSubmit}>Qo&apos;shish</Button>
					</ModalFooter>
				</ModalContent>
			</Modal>

			<Modal isOpen={!!selected} onClose={() => setSelected(null)} size="lg" isCentered>
				<ModalOverlay />
				<ModalContent>
					<ModalHeader>O&apos;quvchi ma&apos;lumotlari</ModalHeader>
					<ModalCloseButton />
					<ModalBody pb={6}>
						{selected && (
							<SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
								<Box><Text color="gray.500" fontSize="sm">F.I.Sh</Text><Text fontWeight="semibold">{selected.fullName}</Text></Box>
								<Box><Text color="gray.500" fontSize="sm">Sinf</Text><Text fontWeight="semibold">{selected.class}</Text></Box>
								<Box><Text color="gray.500" fontSize="sm">Telefon</Text><Text fontWeight="semibold">{selected.phone}</Text></Box>
								<Box><Text color="gray.500" fontSize="sm">Manzil</Text><Text fontWeight="semibold">{selected.address}</Text></Box>
								<Box><Text color="gray.500" fontSize="sm">O&apos;qituvchi</Text><Text fontWeight="semibold">{selected.teacherName || '-'}</Text></Box>
								<Box><Text color="gray.500" fontSize="sm">O&apos;qituvchi telefoni</Text><Text fontWeight="semibold">{selected.teacherPhone || '-'}</Text></Box>
							</SimpleGrid>
						)}
					</ModalBody>
				</ModalContent>
			</Modal>
		</DirektorLayout>
	);
}

function FlexControls({ query, setQuery, onAdd }: { query: string; setQuery: (value: string) => void; onAdd: () => void }) {
	return (
		<Box display="flex" gap={3} mt={5} flexWrap="wrap">
			<InputGroup maxW="500px">
				<InputLeftElement h="full"><AiOutlineSearch /></InputLeftElement>
				<Input h={12} pl={12} value={query} onChange={event => setQuery(event.target.value)} placeholder="Ism, maktab yoki sinf bo'yicha..." />
			</InputGroup>
			<Button leftIcon={<AiOutlinePlus />} colorScheme="blue" h={12} onClick={onAdd}>
				O&apos;quvchi qo&apos;shish
			</Button>
		</Box>
	);
}

export default function DirektorStudentPage() {
	return (
		<SimAuthProvider>
			<StudentContent />
		</SimAuthProvider>
	);
}
