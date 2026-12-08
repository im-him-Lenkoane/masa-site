import Link from 'next/link';
import { LEVELS } from '../lib/site';

export default function Home() {
  return (
    <>
      <section className='hero'>
        <div className='wrap'>
          <h1>Free study material for every learner.</h1>
          <p className='lead'>Notes, exam prep and practice questions from Grade R to university, with video lessons you can watch on your phone. Pick your level to start.</p>
          <div className='actions'>
            <Link className='btn btn-red' href='/repository'>Browse the master repository</Link>
            <Link className='btn btn-gold' href='/login'>Learner login</Link>
          </div>
        </div>
      </section>
      <section className='section'>
        <div className='wrap'>
          <h2>Choose your level</h2>
          <div className='grid'>
            {LEVELS.map((l) => (
              <article className='card' key={l.slug}>
                <h3><Link className='cardlink' href={'/browse/' + l.slug}>{l.name}</Link></h3>
                <p className='muted'>{l.range}</p>
                <p>{l.blurb}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className='section band'>
        <div className='wrap grid'>
          <div>
            <h2>Learners</h2>
            <p>Sign in with your Morgan26 learner account to open resources marked for enrolled learners.</p>
            <Link className='btn btn-red' href='/login'>Learner login</Link>
          </div>
          <div>
            <h2>Contribute</h2>
            <p>Teachers and volunteers can share notes, past papers and YouTube lessons. Every upload is checked by an administrator before it goes live.</p>
            <Link className='btn btn-gold' href='/apply'>Apply to contribute</Link>
          </div>
        </div>
      </section>
    </>
  );
}
