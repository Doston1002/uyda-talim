import type { GetServerSideProps } from 'next';

export const getServerSideProps: GetServerSideProps = async () => ({
	redirect: {
		destination: '/student-information-management',
		permanent: false,
	},
});

export default function DirectorDashboardPage() {
	return null;
}