import { Link, useOutletContext } from 'react-router-dom';
import SubjectCard from '../components/SubjectCard.jsx';

export default function DashboardPage() {
  const { name, urn, subjects } = useOutletContext();

  return (
    <section>
      <div className="student">
        <div>
          <h1 className="page-title">{name}</h1>
          <p className="student__urn">URN {urn}</p>
        </div>
        <Link className="btn btn--outline" to="/grievance">Raise a grievance</Link>
      </div>

      <div className="sheets">
        {subjects.map((s) => <SubjectCard key={s.subject} subject={s} />)}
      </div>
    </section>
  );
}
