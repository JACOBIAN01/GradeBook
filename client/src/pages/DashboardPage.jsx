import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api } from '../api/ApiClient.js';
import SubjectCard from '../components/SubjectCard.jsx';
import AisdDetails from '../components/AisdDetails.jsx';

export default function DashboardPage() {
  const { name, urn, subjects } = useOutletContext();
  const [openGrievances, setOpenGrievances] = useState(null);

  // Small extra: show how many of the student's grievances are still pending.
  useEffect(() => {
    let active = true;
    api.getMyGrievances()
      .then(({ grievances }) => active && setOpenGrievances(grievances.filter((g) => g.status !== 'Resolved').length))
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <section>
      <div className="student">
        <div>
          <h1 className="page-title">{name}</h1>
          <p className="student__urn">URN {urn}</p>
        </div>
        <div className="actions actions--tight">
          <Link className="btn btn--outline" to="/grievances">
            My grievances{openGrievances ? ` (${openGrievances} pending)` : ''}
          </Link>
          <Link className="btn btn--outline" to="/grievance">Raise a grievance</Link>
        </div>
      </div>

      <div className="sheets">
        {subjects.map((s) => (
          <SubjectCard key={s.subject} subject={s}>
            {s.hasDetails ? <AisdDetails /> : null}
          </SubjectCard>
        ))}
      </div>
    </section>
  );
}
