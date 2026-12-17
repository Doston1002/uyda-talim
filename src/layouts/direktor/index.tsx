import {
	Avatar,
	Box,
	Button,
	Flex,
	HStack,
	Icon,
	IconButton,
	Text,
	useColorModeValue,
} from '@chakra-ui/react';
import { useRouter } from 'next/router';
import { ReactNode, useState } from 'react';
import {
	AiOutlineDashboard,
	AiOutlineTeam,
	AiOutlineUser,
	AiOutlineUserAdd,
	AiOutlineMenu,
	AiOutlineLogout,
} from 'react-icons/ai';
import { useSimAuth } from 'src/student-information-management/contexts/SimAuthContext';

interface DirektorLayoutProps {
	children: ReactNode;
}

const menuItems = [
	{ label: 'Bosh sahifa', route: '/direktor/dashboard', icon: AiOutlineDashboard },
	{ label: "O'quvchilar", route: '/direktor/student', icon: AiOutlineTeam },
	{ label: "Qo'shish", route: '/direktor/teacher', icon: AiOutlineUserAdd },
];

export default function DirektorLayout({ children }: DirektorLayoutProps) {
	const router = useRouter();
	const { user, logout } = useSimAuth();
	const [toggle, setToggle] = useState(false);
	const bg = useColorModeValue('gray.50', 'gray.900');
	const border = useColorModeValue('gray.200', 'gray.700');

	if (!user) {
		return null;
	}

	const handleLogout = () => {
		logout();
		router.push('/auth');
	};

	const initial = user.email?.charAt(0).toUpperCase() || 'D';

	return (
		<Box minH="100vh" bg={bg}>
			<Flex
				pos="fixed"
				top={0}
				left={0}
				right={0}
				zIndex={1001}
				h="10vh"
				minH="72px"
				align="center"
				justify="space-between"
				px={{ base: 4, lg: 8 }}
				bg={useColorModeValue('white', 'gray.800')}
				borderBottom="1px"
				borderColor={border}
			>
				<HStack spacing={3}>
					<IconButton
						aria-label="Menyu"
						icon={<AiOutlineMenu />}
						variant="ghost"
						display={{ base: 'flex', lg: 'none' }}
						onClick={() => setToggle(prev => !prev)}
					/>
					<Flex
						w={{ base: 10, sm: 12 }}
						h={{ base: 10, sm: 12 }}
						bg="blue.600"
						color="white"
						rounded="xl"
						align="center"
						justify="center"
					>
						<AiOutlineUser size={26} />
					</Flex>
					<Box>
						<Text fontSize="xs" color="gray.500">Boshqaruv paneli</Text>
						<Text fontSize={{ base: 'md', sm: 'xl' }} fontWeight="bold" color="blue.700">
							Inklyuziv Ta&apos;lim
						</Text>
						<Text fontSize="xs" color="blue.600" fontWeight="semibold">Direktor</Text>
					</Box>
				</HStack>

				<HStack spacing={3}>
					<Avatar name={initial} bg="blue.600" color="white" size="md" />
					<Box display={{ base: 'none', md: 'block' }} maxW="220px">
						<Text fontSize="sm" fontWeight="semibold">Direktor</Text>
						<Text fontSize="xs" color="gray.500" isTruncated>{user.email}</Text>
					</Box>
					<Button leftIcon={<AiOutlineLogout />} variant="outline" onClick={handleLogout}>
						Chiqish
					</Button>
				</HStack>
			</Flex>

			<Box
				pos="fixed"
				left={{ base: toggle ? 0 : '-100%', lg: 0 }}
				top="10vh"
				bottom={0}
				w={{ base: '260px', lg: '300px' }}
				bg={useColorModeValue('gray.50', 'gray.800')}
				borderRight="1px"
				borderColor={border}
				zIndex={1000}
				px={5}
				py={8}
				transition="all .3s"
			>
				<Text mb={4} fontWeight="semibold" fontSize="lg">Boshqaruv</Text>
				{menuItems.map(item => {
					const active =
						router.pathname === item.route ||
						router.pathname.startsWith(`${item.route}/`);
					return (
						<Button
							key={item.route}
							leftIcon={<Icon as={item.icon} />}
							w="full"
							h={14}
							mt={2}
							justifyContent="flex-start"
							colorScheme={active ? 'blue' : 'gray'}
							variant={active ? 'solid' : 'ghost'}
							onClick={() => {
								setToggle(false);
								router.push(item.route);
							}}
						>
							{item.label}
						</Button>
					);
				})}
			</Box>

			<Box pt="10vh" pl={{ base: 0, lg: '300px' }} minH="100vh">
				<Box maxW="1100px" mx="auto" px={{ base: 4, sm: 6, lg: 8 }} py={8}>
					{children}
				</Box>
			</Box>
		</Box>
	);
}
