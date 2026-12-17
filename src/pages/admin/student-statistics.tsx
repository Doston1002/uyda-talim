import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { getRoleFromToken } from 'src/helpers/token.helper';
import { withAdminLayout } from 'src/layouts/admin';
import SimStatisticsPageComponent from 'src/page-component/admin-page-component/sim-statistics-page-component';

const StudentStatisticsPage = () => {
	const router = useRouter();
	const userRole = getRoleFromToken();

	useEffect(() => {
		if (userRole !== 'ADMIN') router.push('/');
	}, [router, userRole]);

	if (userRole !== 'ADMIN') return null;
	return <SimStatisticsPageComponent view="students" />;
};

export default withAdminLayout(StudentStatisticsPage);
