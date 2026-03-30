'use client';

import { useEffect, useState } from 'react';

interface TeamMember {
  name: string;
  number: number;
}

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchMembers = () => {
      fetch('/api/team')
        .then((res) => res.json())
        .then((data) => {
          if (data.error) {
            setError(data.error);
          } else {
            setMembers(data);
          }
          setLoading(false);
        })
        .catch(() => {
          setError('Failed to fetch team members.');
          setLoading(false);
        });
    };

    fetchMembers();                          // fetch immediately
    const interval = setInterval(fetchMembers, 5000); // 🔄 refresh every 5 seconds
    return () => clearInterval(interval);    // cleanup on unmount
  }, []);

  if (loading) return <p>Loading...</p>;
  if (error)   return <p>Error: {error}</p>;

  return (
    <div>
      <h1>Team Members</h1>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Number</th>
          </tr>
        </thead>
        <tbody>
          {members.map((member, index) => (
            <tr key={index}>
              <td>{member.name}</td>
              <td>{member.number}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}