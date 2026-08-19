import { describe, it, expect, vi } from 'vitest';
import { supabase } from '../../supabase';
import { useStudents } from '../../hooks/useStudents';
import { renderHook, waitFor } from '@testing-library/react';
import { UserRole, ResidentialStatus } from '../../types';

// Mock Supabase client
vi.mock('../../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(),
    })),
  },
}));

describe('useStudents hook mapping logic', () => {
  it('correctly maps database student records to frontend Student types', async () => {
    const mockDbData = [
      {
        id: 'user1',
        roll_number: 'REG1001',
        accommodation_type: 'hosteler',
        users: { full_name: 'John Doe', email: 'john@example.com' }
      },
      {
        id: 'user2',
        roll_number: 'REG1002',
        accommodation_type: 'dayscholar',
        users: { full_name: 'Jane Doe', email: 'jane@example.com' }
      }
    ];

    // Setup mock return
    (supabase.from as any).mockReturnValue({
      select: vi.fn().mockResolvedValue({ data: mockDbData, error: null })
    });

    const { result } = renderHook(() => useStudents());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const students = result.current.students;
    
    // Assert array length
    expect(students.length).toBe(2);

    // Assert mapping logic
    expect(students[0].role).toBe(UserRole.STUDENT);
    expect(students[0].id).toBe('user1');
    expect(students[0].regNo).toBe('REG1001');
    expect(students[0].residentialStatus).toBe(ResidentialStatus.HOSTELER);
    expect(students[0].name).toBe('John Doe'); // Merged from users

    expect(students[1].residentialStatus).toBe(ResidentialStatus.DAY_SCHOLAR);
  });
});
