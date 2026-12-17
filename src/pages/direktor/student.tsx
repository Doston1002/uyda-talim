import {
	Box,
	Button,
	FormControl,
	FormLabel,
	Heading,
	Input,
	InputGroup,
	InputLeftElement,
	Link,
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
import { AiOutlineSearch, AiOutlinePlus, AiOutlineEye, AiOutlineDelete, AiOutlineEdit } from 'react-icons/ai';
import DirektorLayout from 'src/layouts/direktor';
import { SimAuthProvider, useSimAuth } from 'src/student-information-management/contexts/SimAuthContext';
import { getSimApiUrl } from 'src/student-information-management/api';
import { Student } from 'src/student-information-management/types/student';
import { SimEducationMedicalFields, type EducationTypeValue } from 'src/student-information-management/components/SimEducationMedicalFields';
import { calculateIllnessPeriod } from 'src/student-information-management/utils/illness-duration';
import { districtsData, regions } from 'src/student-information-management/data/uzbekistan-regions';

type StudentApiRecord = Student & { _id?: string };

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
	const [deletingStudentId, setDeletingStudentId] = useState<string | null>(null);
	const [selectedRegionId, setSelectedRegionId] = useState<number | null>(null);
	const [selected, setSelected] = useState<Student | null>(null);
	const [editingStudent, setEditingStudent] = useState<Student | null>(null);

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
			.then(data => setStudents(
				Array.isArray(data)
					? data.map((record: StudentApiRecord) => ({ ...record, id: record.id || record._id || '' }))
					: [],
			))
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

		const payload: Record<string, string> = {
			fullName: form.fullName,
			birthDate: form.birthDate,
			class: form.class,
			phone: form.phone,
			address: form.address,
			academicYear: form.academicYear,
			notes: form.notes,
			accommodations: form.accommodations,
			educationType: form.educationType,
			teacherName: form.teacherName,
			teacherPhone: form.teacherPhone,
			region: form.region,
			districtOrCity: form.districtOrCity,
			illnessType: form.illnessType,
		};
		if (form.educationType === 'uyda') {
			payload.conclusionDate = '';
			payload.illnessEndDate = form.validityPeriod;
			payload.illnessEndDateMax = '';
		} else {
			payload.conclusionDate = form.conclusionDate;
			payload.illnessEndDate = illnessPeriod?.endDate || '';
			payload.illnessEndDateMax = illnessPeriod?.endDateMax || '';
		}

		setIsSubmitting(true);
		try {
			let response: Response;
			if (editingStudent) {
				const studentId = editingStudent.id || (editingStudent as StudentApiRecord)._id;
				if (!studentId) {
					toast({ title: "O'quvchi identifikatori topilmadi", status: 'error', duration: 3000, isClosable: true });
					return;
				}

				if (conclusionFile) {
					const body = new FormData();
					Object.entries(payload).forEach(([key, value]) => body.append(key, value));
					body.append('file', conclusionFile);
					response = await fetch(`${getSimApiUrl()}/students/${encodeURIComponent(studentId)}/upload`, {
						method: 'PUT',
						headers: user.accessToken ? { Authorization: `Bearer ${user.accessToken}` } : {},
						body,
					});
				} else {
					response = await fetch(`${getSimApiUrl()}/students/${encodeURIComponent(studentId)}`, {
						method: 'PUT',
						headers: {
							'Content-Type': 'application/json',
							...(user.accessToken ? { Authorization: `Bearer ${user.accessToken}` } : {}),
						},
						body: JSON.stringify(payload),
					});
				}
			} else {
				if (!user.email) {
					toast({ title: 'Foydalanuvchi sessiyasi topilmadi. Qayta tizimga kiring.', status: 'error', duration: 3000, isClosable: true });
					return;
				}
				const body = new FormData();
				Object.entries(payload).forEach(([key, value]) => body.append(key, value));
				body.append('createdBy', user.email);
				if (conclusionFile) body.append('file', conclusionFile);
				response = await fetch(`${getSimApiUrl()}/students/upload`, {
					method: 'POST',
					headers: user.accessToken ? { Authorization: `Bearer ${user.accessToken}` } : {},
					body,
				});
			}
			if (!response.ok) {
				const error = await response.json().catch(() => ({ message: "O'quvchini qo'shishda xatolik" }));
				const message = Array.isArray(error.message) ? error.message.join(', ') : error.message;
				toast({ title: message || `Server xatosi (${response.status})`, status: 'error', duration: 3000, isClosable: true });
				return;
			}
			const saved = await response.json() as StudentApiRecord;
			if (editingStudent) {
				const updatedStudent = {
					...editingStudent,
					...saved,
					id: saved.id || saved._id || editingStudent.id,
					uploadedFiles: saved.uploadedFiles ?? editingStudent.uploadedFiles,
				};
				setStudents(current => current.map(student => student.id === editingStudent.id ? updatedStudent : student));
				toast({ title: "O'quvchi ma'lumotlari yangilandi", status: 'success', duration: 3000, isClosable: true });
				setEditingStudent(null);
			} else {
				toast({ title: "O'quvchi qo'shildi", status: 'success', duration: 3000, isClosable: true });
				loadStudents();
			}
			setForm(emptyForm);
			setConclusionFile(null);
			setSelectedRegionId(null);
			onClose();
		} catch {
			toast({ title: "O'quvchini saqlashda tarmoq xatosi. Qaytadan urinib ko'ring.", status: 'error', duration: 3000, isClosable: true });
		} finally {
			setIsSubmitting(false);
		}
	};

	const openAddStudent = () => {
		setEditingStudent(null);
		setForm(emptyForm);
		setConclusionFile(null);
		setSelectedRegionId(null);
		onOpen();
	};

	const openEditStudent = (student: Student) => {
		const region = regions.find(item => item.name === student.region);
		setEditingStudent(student);
		setForm({
			fullName: student.fullName || '',
			birthDate: student.birthDate || '',
			class: student.class || '',
			educationType: student.educationType || '',
			phone: student.phone || '',
			address: student.address || '',
			academicYear: student.academicYear || '2026-2027',
			teacherName: student.teacherName || '',
			teacherPhone: student.teacherPhone || '',
			illnessType: student.illnessType || '',
			conclusionDate: student.conclusionDate || '',
			validityPeriod: student.educationType === 'uyda' ? student.illnessEndDate || '' : '',
			region: student.region || '',
			districtOrCity: student.districtOrCity || '',
			notes: student.notes || '',
			accommodations: student.accommodations || '',
		});
		setConclusionFile(null);
		setSelectedRegionId(region?.id ?? null);
		onOpen();
	};

	const closeStudentForm = () => {
		onClose();
		setEditingStudent(null);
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
		const studentId = student.id || (student as StudentApiRecord)._id;
		if (!studentId) {
			toast({ title: "O'quvchi identifikatori topilmadi", status: 'error', duration: 3000, isClosable: true });
			return;
		}
		setDeletingStudentId(studentId);
		try {
			const response = await fetch(`${getSimApiUrl()}/students/${encodeURIComponent(studentId)}`, {
				method: 'DELETE',
				headers: user?.accessToken ? { Authorization: `Bearer ${user.accessToken}` } : {},
			});
			if (!response.ok) {
				const error = await response.json().catch(() => ({}));
				const message = Array.isArray(error.message) ? error.message.join(', ') : error.message;
				toast({ title: message || `O'chirishda xatolik (server: ${response.status})`, status: 'error', duration: 3000, isClosable: true });
				return;
			}
			setStudents(current => current.filter(item => item.id !== studentId));
			toast({ title: "O'quvchi o'chirildi", status: 'success', duration: 3000, isClosable: true });
		} catch {
			toast({ title: "O'chirishda tarmoq xatosi. Qaytadan urinib ko'ring.", status: 'error', duration: 3000, isClosable: true });
		} finally {
			setDeletingStudentId(null);
		}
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
					onAdd={openAddStudent}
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
											mr={2}
											colorScheme="blue"
											variant="ghost"
											aria-label="Tahrirlash"
											leftIcon={<AiOutlineEdit />}
											onClick={() => openEditStudent(student)}
										>
											Tahrirlash
										</Button>
										<Button
											size="sm"
											colorScheme="red"
											variant="ghost"
											aria-label="O'chirish"
											leftIcon={<AiOutlineDelete />}
											onClick={() => handleDelete(student)}
											isLoading={deletingStudentId === student.id}
											isDisabled={!!deletingStudentId && deletingStudentId !== student.id}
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

			<Modal isOpen={isOpen || !!editingStudent} onClose={closeStudentForm} size="4xl" isCentered scrollBehavior="inside">
				<ModalOverlay />
				<ModalContent>
					<ModalHeader>{editingStudent ? 'O‘quvchini tahrirlash' : 'Yangi o‘quvchi qo‘shish'}</ModalHeader>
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
								filePlaceholder={editingStudent ? 'Yangi PDF fayl (ixtiyoriy)' : 'PDF faylni tanlang'}
							/>
							{editingStudent?.uploadedFiles?.length ? (
								<Box gridColumn={{ base: 'auto', md: 'span 2' }}>
									<Text mb={2} fontSize="sm" color="gray.600">Mavjud xulosa fayllari</Text>
									{editingStudent.uploadedFiles.map((file, index) => (
										<Link
											key={`${file.filename}-${index}`}
											display="block"
											href={`${getSimApiUrl()}/students/download/${encodeURIComponent(file.filename)}`}
											isExternal
											color="blue.600"
										>
											{file.originalname || file.filename}
										</Link>
									))}
								</Box>
							) : null}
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
						<Button mr={3} variant="ghost" onClick={closeStudentForm} isDisabled={isSubmitting}>Bekor qilish</Button>
						<Button colorScheme="blue" onClick={handleSubmit} isLoading={isSubmitting}>
							{editingStudent ? 'Saqlash' : 'Qo‘shish'}
						</Button>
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
