import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabase';
import { Student, UserRole, ResidentialStatus } from '../types';

export const useStudents = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('students')
        .select('*, departments(department_code)');
        
      if (fetchError) throw fetchError;

      if (data) {
        // Map the typed database response to our frontend types
        const mappedStudents = data.map((s: any) => ({
          ...s,
          role: UserRole.STUDENT,
          id: s.user_id || s.roll_number,
          name: s.full_name,
          residentialStatus: s.accommodation_type === 'hosteler' ? ResidentialStatus.HOSTELER : ResidentialStatus.DAY_SCHOLAR,
          regNo: s.roll_number,
          rollNo: s.roll_number,
          studentRegNo: s.roll_number,
          department: s.departments?.department_code,
          collegeClass: s.year,
        })) as unknown as Student[]; // Still casting because of relations
        
        setStudents(mappedStudents);
      }
    } catch (err: any) {
      console.error("Error fetching students:", err);
      setError(err.message || 'Failed to fetch students');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  return { students, setStudents, loading, error, refreshStudents: fetchStudents };
};
