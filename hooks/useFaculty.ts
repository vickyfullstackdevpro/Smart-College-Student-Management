import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';
import { Faculty, UserRole } from '../types';

export const useFaculty = () => {
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFaculty = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('faculties')
        .select('*, departments!faculties_department_id_fkey(department_code)');
        
      if (fetchError) throw fetchError;

      if (data) {
        const mappedFaculty = data.map((f: any) => ({
          ...f,
          role: f.role === 'PRINCIPAL' ? UserRole.PRINCIPAL : UserRole.FACULTY,
          id: f.faculty_id,
          name: f.full_name,
          username: f.user_id,
          department: f.departments?.department_code,
          facultyRole: f.designation,
          academicDetails: f.qualification,
          experienceYears: f.experience_years,
          joiningDate: f.joining_date
        })) as unknown as Faculty[];
        
        setFacultyList(mappedFaculty);
      }
    } catch (err: any) {
      console.error("Error fetching faculty:", err);
      setError(err.message || 'Failed to fetch faculty');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFaculty();
  }, [fetchFaculty]);

  return { facultyList, setFacultyList, loading, error, refreshFaculty: fetchFaculty };
};
