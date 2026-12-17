export interface SimStatistics {
	studentCount: number;
	directorCount: number;
	studentsByRegion: { name: string; count: number }[];
	studentsByEducationType: { name: string; count: number }[];
	studentsByAcademicYear: { name: string; count: number }[];
	directorsByRegion: { name: string; count: number }[];
}

export interface SimStudentSummary {
	id: string;
	fullName: string;
	class: string;
	schoolName: string;
	educationType: 'uyda' | 'inklyuziv';
	academicYear: string;
	region?: string;
	districtOrCity?: string;
	createdAt: string;
}

export interface SimDirectorSummary {
	id: string;
	email: string;
	fullName?: string;
	schoolName: string;
	region: string;
	districtOrCity: string;
	phone?: string;
	createdAt: string;
}
