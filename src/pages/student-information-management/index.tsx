import { SimApp, SimAuthProvider } from 'src/student-information-management';
import Seo from 'src/layouts/seo/seo';
import { useRouter } from 'next/router';
import { useEffect } from 'react';

export default function StudentInformationManagementPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/direktor/dashboard');
  }, [router]);

  return (
    <Seo
      metaTitle="Inklyuziv Ta'lim | Boshqaruv paneli"
      metaDescription="Inklyuziv ta'lim tizimi — o'quvchilar va direktorlarni boshqarish"
    >
      <SimAuthProvider>
        <SimApp />
      </SimAuthProvider>
    </Seo>
  );
}
