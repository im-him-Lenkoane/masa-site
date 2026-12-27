'use strict';
// ADMIN: edit this file to add content.
// videos: {title:'Lesson 1', id:'11-character YouTube ID'}
// docs:   {title:'Notes', file:'docs/notes.pdf'}
const course = (slug, name, group, units) => ({slug, name, group, units: units.split('; '), videos: [], docs: []});
const M = 'Matric (CAPS)', U = 'University';
const COURSES = [
  course('physical-sciences','Physical Sciences',M,'Momentum and impulse; Vertical projectile motion; Work, energy and power; Doppler effect; Organic chemistry; Rates of reaction; Chemical equilibrium; Acids and bases; Electric circuits; Electrodynamics; Photoelectric effect; Electrochemistry'),
  course('life-sciences','Life Sciences',M,'DNA: the code of life; Meiosis; Reproduction in vertebrates; Human reproduction; Genetics and inheritance; Nervous system and senses; Endocrine system and homeostasis; Plant responses; Evolution'),
  course('mathematics','Mathematics',M,'Sequences and series; Functions and inverses; Finance, growth and decay; Trigonometry; Polynomials; Differential calculus; Analytical geometry; Euclidean geometry; Statistics; Counting and probability'),
  course('accounting','Accounting',M,'Company financial statements; Cash flow statements; Analysis and interpretation; Corporate governance; Inventory valuation; Reconciliations and VAT; Cost accounting; Budgeting'),
  course('calculus-1','Calculus 1',U,'Limits; Continuity; Differentiation; Applications of derivatives; Introduction to integration'),
  course('calculus-2','Calculus 2',U,'Integration techniques; Applications of integrals; Improper integrals; Sequences and series'),
  course('linear-algebra','Linear Algebra',U,'Linear systems; Matrices and determinants; Vector spaces; Linear transformations; Eigenvalues and eigenvectors'),
  course('numerical-analysis','Numerical Analysis',U,'Errors; Root finding; Interpolation; Numerical integration; Numerical solution of differential equations'),
  course('mechanics','Mechanics',U,'Kinematics; Newton’s laws; Work and energy; Momentum; Rotation')
];
const CODES = {'physical-sciences':'PS12','life-sciences':'LS12','mathematics':'M12','accounting':'ACC12','calculus-1':'CALC1','calculus-2':'CALC2','linear-algebra':'LA','numerical-analysis':'NA','mechanics':'MECH'};
COURSES.forEach((c) => { c.code = CODES[c.slug]; });
