export type ResearchProject = {
  name: string;
  summary: string;
};

export const researchThemes: string[] = [
  'Baryonic feedback and its impact on cosmological observables.',
  'Large-scale structure inference from simulations and survey data.',
  'Simulation-based inference for robust parameter constraints under uncertainty.',
];

export const selectedProjects: ResearchProject[] = [
  {
    name: 'ANTILLES',
    summary:
      'Simulation and modelling work aimed at improving how baryonic processes are represented when interpreting large-scale structure measurements.',
  },
  {
    name: 'SP(k)',
    summary:
      'Methods for understanding how astrophysical effects propagate into power-spectrum level observables and downstream cosmological interpretation.',
  },
  {
    name: 'FLAMINGO-related work',
    summary:
      'Use of large hydrodynamical simulation suites to test analysis pipelines, compare model choices, and quantify uncertainty.',
  },
  {
    name: 'DES contributions',
    summary:
      'Contributions to analysis and interpretation workflows supporting robust large-survey cosmology in the presence of realistic systematics.',
  },
];
