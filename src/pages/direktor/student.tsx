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
	Textarea,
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
import { SimEducationMedicalFields, type EducationTypeValue } from 'src/student-information-management/components/SimEducationMedicalFields';
import { calculateIllnessPeriod } from 'src/student-information-management/utils/illness-duration';
import { districtsData, regions } from 'src/student-information-management/data/uzbekistan-regions';

const emptyForm = {
	fullName: '',
	birthDate: '',
	class: '',
	educationType: '' as EducationTypeValue,
	phone: '',
	address: '',
	academicYear: '2026-2027',
	teacherName: '',
	teacherPhone: '',
	illnessType: '',
	conclusionDate: '',
	validityPeriod: '',
	region: '',
	districtOrCity: '',
	notes: '',
	accommodations: '',
};

function StudentContent() {
	const { user } = useSimAuth();
	const toast = useToast();
	const { isOpen, onOpen, onClose } = useDisclosure();
	const [students, setStudents] = useState<Student[]>([]);
	const [query, setQuery] = useState('');
	const [form, setForm] = useState(emptyForm);
	const [conclusionFile, setConclusionFile] = useState<File | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [selectedRegionId, setSelectedRegionId] = useState<number | null>(null);
	const [selected, setSelected] = useState<Student | null>(null);

	const availableDistricts = useMemo(
		() => selectedRegionId ? districtsData[selectedRegionId] || [] : [],
		[selectedRegionId],
	);
	const illnessPeriod = useMemo(() => {
		if (form.educationType !== 'inklyuziv' || !form.illnessType || !form.conclusionDate) return null;
		return calculateIllnessPeriod(form.illnessType, form.conclusionDate, form.academicYear);
	}, [form.educationType, form.illnessType, form.conclusionDate, form.academicYear]);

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
		if (!form.fullName || !form.birthDate || !form.class || !form.educationType || !form.phone || !form.address || !form.region || !form.districtOrCity) {
			toast({ title: 'Majburiy maydonlarni to‘ldiring', status: 'error', duration: 3000, isClosable: true });
			return;
		}

		if (!user?.email) {
			toast({ title: 'Foydalanuvchi sessiyasi topilmadi. Qayta tizimga kiring.', status: 'error', duration: 3000, isClosable: true });
			return;
		}

		const body = new FormData();
		const formFields: Array<keyof typeof emptyForm> = [
			'fullName',
			'birthDate',
			'class',
			'phone',
			'address',
			'academicYear',
			'notes',
			'accommodations',
			'educationType',
			'teacherName',
			'teacherPhone',
			'region',
			'districtOrCity',
			'illnessType',
		];
		formFields.forEach(key => body.append(key, form[key]));
		body.append('createdBy', user.email);
		if (form.educationType === 'uyda') {
			body.append('conclusionDate', '');
			body.append('illnessEndDate', form.validityPeriod);
			body.append('illnessEndDateMax', '');
		} else {
			body.append('conclusionDate', form.conclusionDate);
			body.append('illnessEndDate', illnessPeriod?.endDate || '');
			body.append('illnessEndDateMax', illnessPeriod?.endDateMax || '');
		}
		if (conclusionFile) body.append('file', conclusionFile);

		setIsSubmitting(true);
		try {
			const response = await fetch(`${getSimApiUrl()}/students/upload`, {
				method: 'POST',
				headers: user.accessToken ? { Authorization: `Bearer ${user.accessToken}` } : {},
				body,
			});
			if (!response.ok) {
				const error = await response.json().catch(() => ({ message: "O'quvchini qo'shishda xatolik" }));
				toast({ title: error.message, status: 'error', duration: 3000, isClosable: true });
				return;
			}
			toast({ title: "O'quvchi qo'shildi", status: 'success', duration: 3000, isClosable: true });
			setForm(emptyForm);
			setConclusionFile(null);
			setSelectedRegionId(null);
			onClose();
			loadStudents();
		} catch {
			toast({ title: 'Tarmoq xatosi. Qaytadan urinib ko‘ring.', status: 'error', duration: 3000, isClosable: true });
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleFormChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
		const { name, value } = event.target;
		if (name === 'educationType') {
			setForm(prev => ({ ...prev, educationType: value as EducationTypeValue, illnessType: '', conclusionDate: '', validityPeriod: '' }));
			setConclusionFile(null);
			return;
		}
		setForm(prev => ({ ...prev, [name]: value }));
	};

	const handleRegionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
		const regionId = Number(event.target.value);
		const region = regions.find(item => item.id === regionId);
		setSelectedRegionId(Number.isNaN(regionId) ? null : regionId);
		setForm(prev => ({ ...prev, region: region?.name || '', districtOrCity: '' }));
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

			<Modal isOpen={isOpen} onClose={onClose} size="4xl" isCentered scrollBehavior="inside">
				<ModalOverlay />
				<ModalContent>
					<ModalHeader>Yangi o&apos;quvchi qo&apos;shish</ModalHeader>
					<ModalCloseButton />
					<ModalBody>
						<SimpleGrid columns={{ base: 1, md: 2 }} spacing={4}>
							<FormControl isRequired>
								<FormLabel>F.I.Sh</FormLabel>
								<Input name="fullName" value={form.fullName} onChange={handleFormChange} />
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Ta&apos;lim turi</FormLabel>
								<Select name="educationType" value={form.educationType} onChange={handleFormChange}>
									<option value="">Tanlang</option>
									<option value="uyda">Uyda ta&apos;lim</option>
									<option value="inklyuziv">Inklyuziv ta&apos;lim</option>
								</Select>
							</FormControl>
							<SimEducationMedicalFields
								educationType={form.educationType}
								illnessType={form.illnessType}
								conclusionDate={form.conclusionDate}
								validityPeriod={form.validityPeriod}
								conclusionFile={conclusionFile}
								academicYear={form.academicYear}
								onChange={handleFormChange}
								onFileChange={event => setConclusionFile(event.target.files?.[0] || null)}
								fileInputId="direktorStudentConclusionFile"
								filePlaceholder="PDF faylni tanlang"
							/>
							<FormControl isRequired>
								<FormLabel>Tug&apos;ilgan sana</FormLabel>
								<Input name="birthDate" type="date" value={form.birthDate} onChange={handleFormChange} />
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Sinf</FormLabel>
								<Select name="class" value={form.class} onChange={handleFormChange}>
									<option value="">Tanlang</option>
									{[1,2,3,4,5,6,7,8,9,10,11].map(value => <option key={value}>{value}-sinf</option>)}
								</Select>
							</FormControl>
							<FormControl>
								<FormLabel>O&apos;qituvchi ismi</FormLabel>
								<Input name="teacherName" value={form.teacherName} onChange={handleFormChange} />
							</FormControl>
							<FormControl>
								<FormLabel>O&apos;qituvchi telefoni</FormLabel>
								<Input name="teacherPhone" type="tel" value={form.teacherPhone} onChange={handleFormChange} placeholder="+998 90 123 45 67" />
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Ota-ona yoki oʻrnini bosuvchi shaxs telefon raqami</FormLabel>
								<Input name="phone" type="tel" value={form.phone} onChange={handleFormChange} placeholder="+998 90 123 45 67" />
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Manzil</FormLabel>
								<Input name="address" value={form.address} onChange={handleFormChange} />
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Yashash manzilining tanlang</FormLabel>
								<Select value={selectedRegionId || ''} onChange={handleRegionChange}>
									<option value="">Viloyatni tanlang</option>
									{regions.map(region => <option key={region.id} value={region.id}>{region.name}</option>)}
								</Select>
							</FormControl>
							<FormControl isRequired>
								<FormLabel>Tuman/Shahar</FormLabel>
								<Select
									name="districtOrCity"
									value={form.districtOrCity}
									onChange={handleFormChange}
									isDisabled={!selectedRegionId}
								>
									<option value="">Tuman/Shaharni tanlang</option>
									{availableDistricts.map((district, index) => <option key={`${district}-${index}`}>{district}</option>)}
								</Select>
							</FormControl>
							<FormControl isRequired>
								<FormLabel>O&apos;quv yili</FormLabel>
								<Select name="academicYear" value={form.academicYear} onChange={handleFormChange}>
									<option value="2026-2027">2026-2027</option>
								</Select>
							</FormControl>
							<FormControl>
								<FormLabel>Izoh</FormLabel>
								<Textarea name="notes" value={form.notes} onChange={handleFormChange} />
							</FormControl>
						</SimpleGrid>
					</ModalBody>
					<ModalFooter>
						<Button mr={3} variant="ghost" onClick={onClose}>Bekor qilish</Button>
						<Button colorScheme="blue" onClick={handleSubmit} isLoading={isSubmitting}>Qo&apos;shish</Button>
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
