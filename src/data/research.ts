export type ResearchProject = {
  name: string;
  summary: string;
};

export const researchThemes: string[] = [
  'Surrogate modelling (Gaussian processes and JAX neural emulators) for expensive physical simulators.',
  'High-dimensional Bayesian inference and MCMC calibration under observational and physical systematics.',
  'Petabyte-scale hydrodynamical simulations of cosmological structure formation and baryonic feedback.',
];

export const selectedProjects: ResearchProject[] = [
  {
    name: 'ANTILLES & SP(k)',
    summary:
      'ANTILLES is a 400-simulation hydrodynamical suite. SP(k) is a Gaussian process emulator built on it that predicts non-linear baryonic power-spectrum suppression, and is included in CAMB and the CosmoSIS standard library.',
  },
  {
    name: 'FLAMINGO',
    summary:
      'Flagship 300-billion-particle cosmological simulation suite calibrated via Gaussian process emulation and MCMC against galaxy and cluster observables (2.3 PB public data release).',
  },
  {
    name: 'tSZ Cosmic Thermal History',
    summary:
      'Tomographic cross-correlation of Planck thermal Sunyaev–Zel’dovich maps with galaxy surveys across 18 FLAMINGO variants to break the S₈–baryonic feedback degeneracy.',
  },
  {
    name: 'The Universe on a Piece of Paper',
    summary:
      'Closed-form dynamical framework isolating dark-matter halo assembly from baryonic feedback efficiency, deployed as a real-time interactive browser model.',
  },
];
