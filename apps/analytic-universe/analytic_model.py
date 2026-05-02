"""Interactive analytic-universe explorer using Bokeh.

This app exposes a compact, equation-driven model for galaxy evolution and
cosmic star formation history. It is designed to be run with:

    bokeh serve apps/analytic-universe/analytic_model.py
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, cast

import astropy.cosmology as cosmology
import numpy as np
import pandas as pd
from astropy import units as u
from astropy import constants as astro_constants
from bokeh.io import curdoc
from bokeh.layouts import column, row
from bokeh.models import ColumnDataSource, InlineStyleSheet, Range1d
from bokeh.models.widgets import Slider, Div
from bokeh.plotting import figure
from bokeh.themes import built_in_themes
from numpy.typing import NDArray
from scipy import special

# -----------------------------
# Constants and configuration
# -----------------------------

FloatArray = NDArray[np.float64]

DATA_DIR = Path(__file__).resolve().parent / "data"

# Cosmological parameters
H0 = 67.77
OMEGA_M = 0.307
OMEGA_B = 0.04825
BARYON_FRACTION = OMEGA_B / OMEGA_M

# Model constants
M0 = 1e12
S_NORMALIZATION = 3.98
GAMMA = 0.3
S0 = S_NORMALIZATION / (M0 ** -GAMMA)

# Numerical grids
DLOGM = 0.1
LOGM_GRID = np.arange(6.0, 16.5, DLOGM)
MASS_GRID = np.power(10.0, LOGM_GRID)
T_ARRAY = np.logspace(-2.0, np.log10(40.0), 100)

# Bokeh presentation
PLOT_SIZE = 360
PLOT_GAP = 18
PLOT_GRID_WIDTH = PLOT_SIZE * 2 + PLOT_GAP
PLOT_GRID_HEIGHT = PLOT_SIZE * 3 + PLOT_GAP * 2
POINT_COLOR = "darkturquoise"
MODEL_COLOR = "#4a90e2"
LAMBDA_LINE_COLOR = "darkorchid"

CONTROL_TEXT_COLOR = "#0f172a"
CONTROL_BG_COLOR = "#f8fafc"
CONTROL_BORDER_COLOR = "#cbd5e1"


# -----------------------------
# Core cosmology setup
# -----------------------------

PLANCK = cast(
    Any,
    cosmology.FlatLambdaCDM(H0=H0, Om0=OMEGA_M, Ob0=OMEGA_B, Tcmb0=0.0 * u.K),  # type: ignore[call-arg]
)
ASTRO_CONSTANTS = cast(Any, astro_constants)

RHO_MATTER = float(
    (
        cast(Any, PLANCK.critical_density(0)).to(u.Msun / (u.Mpc**3))
        * cast(float, PLANCK.Om0)
    ).value
)

G_MPC_MSUN_GYR = float(
    cast(Any, ASTRO_CONSTANTS.G.to(u.Mpc**3 * u.Msun**-1 * u.Gyr**-2)).value
)
C_MPC_GYR = float(cast(Any, ASTRO_CONSTANTS.c.to(u.Mpc / u.Gyr)).value)
H0_GYR_INV = float(cast(Any, (H0 * u.km / u.s / u.Mpc).to(1 / u.Gyr)).value)

TM = np.sqrt(3.0 / (8.0 * np.pi * G_MPC_MSUN_GYR * RHO_MATTER))
TLAMBDA0 = 1.0 / (H0_GYR_INV * np.sqrt(1.0 - OMEGA_M))
LAMBDA0 = np.sqrt(3.0 / (C_MPC_GYR**2 * TLAMBDA0**2))
TLAMBDA = np.sqrt(3.0 / (C_MPC_GYR**2 * LAMBDA0**2))


# -----------------------------
# Model functions
# -----------------------------

def star_formation_efficiency(
    eps_n: float,
    mass: FloatArray,
    alpha: float,
    beta: float,
    m_crit: float,
) -> FloatArray:
    """Return stellar efficiency as a function of halo mass.

    Args:
        eps_n: Efficiency normalization.
        mass: Halo-mass array.
        alpha: Low-mass slope.
        beta: High-mass slope.
        m_crit: Characteristic halo mass.

    Returns:
        Array of baryon-conversion efficiencies.
    """
    factor = (mass / m_crit) ** beta + (mass / m_crit) ** -alpha
    return 2.0 * eps_n * BARYON_FRACTION * factor**-1


def efficiency_derivative(mass: FloatArray, alpha: float, beta: float, m_crit: float) -> FloatArray:
    """Return derivative correction used for SMF transformation.

    Args:
        mass: Halo-mass array.
        alpha: Low-mass slope.
        beta: High-mass slope.
        m_crit: Characteristic halo mass.

    Returns:
        Derivative term for mapping from HMF to SMF.
    """
    a_term = 1.0 + alpha
    b_term = 1.0 + (mass / m_crit) ** (alpha + beta)
    c_term = special.hyp2f1(
        1,
        (1 + alpha) / (alpha + beta),
        1 + (1 + alpha) / (alpha + beta),
        -(mass / m_crit) ** (alpha + beta),
    )
    return a_term / (b_term * c_term)


def halo_mass_function_dex(
    mass: FloatArray,
    time_gyr: float,
    tm: float = 26.0399,
    tlambda: float = 17.3317,
) -> FloatArray:
    """Approximate halo mass function in dex units.

    Args:
        mass: Halo-mass array.
        time_gyr: Cosmic time in Gyr.
        tm: Matter timescale.
        tlambda: Dark-energy timescale.

    Returns:
        Halo mass function per dex.
    """
    s_val = S0 * mass**-GAMMA

    a_term = 81.5919 * RHO_MATTER / np.sqrt(s_val) / time_gyr ** (2.0 / 3.0) / tm ** (4.0 / 3.0) / mass**2
    b_term = 1.0 + 0.1590 * (time_gyr / tlambda) ** 2.0 - 0.01125 * (time_gyr / tlambda) ** 4.0
    c_term = -232382.0 / s_val / time_gyr ** (4.0 / 3.0) / tm ** (8.0 / 3.0)
    d_term = 1.0 + 0.3182 * (time_gyr / tlambda) ** 2.0 + 0.0028 * (time_gyr / tlambda) ** 4.0

    return a_term * b_term * np.exp(c_term * d_term) * mass * np.log(10.0)


def stellar_halo_mass_ratio(
    mass: FloatArray,
    eps_n: float,
    alpha: float,
    beta: float,
    m_crit: float,
) -> FloatArray:
    """Return stellar-to-halo mass ratio from analytic model.

    Args:
        mass: Halo-mass array.
        eps_n: Efficiency normalization.
        alpha: Low-mass slope.
        beta: High-mass slope.
        m_crit: Characteristic halo mass.

    Returns:
        Stellar-to-halo mass ratio array.
    """
    a_term = 2.0 * eps_n * BARYON_FRACTION * (mass / m_crit) ** alpha
    b_term = special.hyp2f1(
        1,
        (1 + alpha) / (alpha + beta),
        1 + (1 + alpha) / (alpha + beta),
        -(mass / m_crit) ** (alpha + beta),
    )
    c_term = 1.0 + alpha
    return a_term * b_term / c_term


def in_situ_fraction_scalar(mass: float, m_crit: float) -> float:
    """Return in-situ star-formation fraction for one halo mass.

    Args:
        mass: Halo mass.
        m_crit: Characteristic halo mass.

    Returns:
        In-situ fraction.
    """
    return (mass / m_crit) ** -0.3 if mass >= m_crit else 1.0


in_situ_fraction = np.vectorize(in_situ_fraction_scalar)


def sfr_analytic(
    mass: FloatArray,
    time_gyr: float,
    eps_n: float,
    alpha: float,
    beta: float,
    m_crit: float,
    tm: float = 26.0399,
    tlambda: float = 17.3317,
) -> FloatArray:
    """Return star-formation rate estimate.

    Args:
        mass: Halo-mass array.
        time_gyr: Cosmic time in Gyr.
        eps_n: Efficiency normalization.
        alpha: Low-mass slope.
        beta: High-mass slope.
        m_crit: Characteristic halo mass.
        tm: Matter timescale.
        tlambda: Dark-energy timescale.

    Returns:
        Star-formation rate array.
    """
    a_term = 5.666e14 / np.sqrt(S_NORMALIZATION) / time_gyr ** (5.0 / 3.0) / tm ** (4.0 / 3.0)
    b_term = 1.0 - 0.3182 * (time_gyr / tlambda) ** 2.0 + 0.0563 * (time_gyr / tlambda) ** 4.0
    eps_star = star_formation_efficiency(eps_n, mass, alpha, beta, m_crit)
    sfr = eps_star * a_term * b_term * (mass / 1e12) ** (GAMMA / 2.0 + 1.0)
    return sfr * in_situ_fraction(mass, m_crit) / (1.0 - 0.42)


def drho_star_approx(
    mass: float,
    time_gyr: FloatArray,
    eps_n: float,
    alpha: float,
    beta: float,
    m_crit: float,
    tm: float = 26.0399,
    tlambda: float = 17.3317,
) -> FloatArray:
    """Return contribution to cosmic SFR density from one halo mass.

    Args:
        mass: Halo mass.
        time_gyr: Time grid.
        eps_n: Efficiency normalization.
        alpha: Low-mass slope.
        beta: High-mass slope.
        m_crit: Characteristic halo mass.
        tm: Matter timescale.
        tlambda: Dark-energy timescale.

    Returns:
        Differential SFR density contribution array.
    """
    s_val = S0 * mass**-GAMMA
    eff = star_formation_efficiency(eps_n, np.asarray([mass], dtype=float), alpha, beta, m_crit)[0]

    a_term = 46230.9 * RHO_MATTER / s_val / time_gyr ** (7.0 / 3.0) / tm ** (8.0 / 3.0)
    b_term = 1.0 - 0.1590 * (time_gyr / tlambda) ** 2.0 - 0.0056 * (time_gyr / tlambda) ** 4.0
    c_term = -232382.0 / s_val / time_gyr ** (4.0 / 3.0) / tm ** (8.0 / 3.0)
    d_term = 1.0 + 0.3182 * (time_gyr / tlambda) ** 2.0 + 0.0028 * (time_gyr / tlambda) ** 4.0

    rhosfr = eff * a_term * b_term * np.exp(c_term * d_term) / 1e9
    return rhosfr * np.log(10.0) * in_situ_fraction(mass, m_crit) / (1.0 - 0.42)


def cosmic_time_from_scale_factor(hubble_h: float, omega_lambda: float, scale_factor: FloatArray) -> FloatArray:
    """Convert scale factor to cosmic time.

    Args:
        hubble_h: Reduced Hubble parameter (H0/100).
        omega_lambda: Dark-energy density fraction.
        scale_factor: Scale-factor array.

    Returns:
        Cosmic-time array in Gyr.
    """
    h_gyr = cast(Any, (hubble_h * 100.0 * u.km / u.s / u.Mpc).to(1 / u.Gyr)).value
    if omega_lambda == 0.0:
        return (1.0 / h_gyr) * (2.0 / 3.0) * scale_factor ** (3.0 / 2.0)

    omega_m = 1.0 - omega_lambda
    numerator = omega_lambda ** 0.5 * scale_factor ** 1.5 + np.sqrt(omega_lambda * scale_factor**3 + omega_m)
    denominator = omega_m**0.5
    return (1.0 / h_gyr) * (2.0 / 3.0) * omega_lambda**-0.5 * np.log(numerator / denominator)


# -----------------------------
# Data + plotting helpers
# -----------------------------

def read_table(path: Path, names: list[str], sep: str = r"\s+") -> pd.DataFrame:
    """Read a table into a DataFrame.

    Args:
        path: Input file path.
        names: Column names.
        sep: Delimiter expression.

    Returns:
        Parsed DataFrame.
    """
    return pd.read_csv(path, sep=sep, comment="#", names=names)


def make_square_log_figure(
    title: str,
    x_range: tuple[float, float],
    y_range: tuple[float, float],
) -> Any:
    """Create a square log-log Bokeh figure.

    Args:
        title: Figure title.
        x_range: x-axis limits.
        y_range: y-axis limits.

    Returns:
        Configured Bokeh figure.
    """
    figure_factory = cast(Any, figure)
    return figure_factory(
        title=title,
        width=PLOT_SIZE,
        height=PLOT_SIZE,
        sizing_mode="fixed",
        tools="crosshair,save",
        x_axis_type="log",
        y_axis_type="log",
        x_range=Range1d(start=x_range[0], end=x_range[1]),
        y_range=Range1d(start=y_range[0], end=y_range[1]),
        toolbar_location="above",
        output_backend="webgl",
    )


def add_errorbars(
    plot: Any,
    x_values: FloatArray,
    y_values: FloatArray,
    yerr_min: FloatArray,
    yerr_plus: FloatArray,
    color: str = POINT_COLOR,
) -> None:
    """Add vertical error bars to a scatter plot.

    Args:
        plot: Bokeh figure.
        x_values: x coordinates.
        y_values: y coordinates.
        yerr_min: Negative error values.
        yerr_plus: Positive error values.
        color: Errorbar color.
    """
    err_xs: list[tuple[float, float]] = []
    err_ys: list[tuple[float, float]] = []
    for x_val, y_val, y_min, y_plus in zip(x_values, y_values, yerr_min, yerr_plus):
        err_xs.append((float(x_val), float(x_val)))
        err_ys.append((float(y_val - y_min), float(y_val + y_plus)))
    plot.multi_line(err_xs, err_ys, color=color, line_alpha=0.5)


def style_plot_for_readability(plot: Any, x_label: str, y_label: str, legend_location: str | None = "top_left") -> None:
    """Apply consistent, readable styling to a plot.

    Args:
        plot: Bokeh figure.
        x_label: x-axis label.
        y_label: y-axis label.
        legend_location: Legend position, or None to disable legend placement.
    """
    plot.xaxis.axis_label = x_label
    plot.yaxis.axis_label = y_label

    plot.title.text_font_size = "12pt"
    plot.xaxis.axis_label_text_font_size = "10pt"
    plot.yaxis.axis_label_text_font_size = "10pt"
    plot.xaxis.major_label_text_font_size = "9pt"
    plot.yaxis.major_label_text_font_size = "9pt"

    if legend_location is not None:
        plot.legend.location = legend_location
        plot.legend.label_text_font_size = "9pt"
        plot.legend.background_fill_alpha = 0.88
        plot.legend.click_policy = "mute"


def compute_curves(
    t_value: float,
    eps_n: float,
    alpha: float,
    beta: float,
    m_crit: float,
    tm_value: float,
    tlambda_value: float,
) -> tuple[FloatArray, FloatArray, FloatArray, FloatArray, FloatArray, FloatArray]:
    """Compute all model curves for current slider parameters.

    Args:
        t_value: Cosmic time in Gyr.
        eps_n: Efficiency normalization.
        alpha: Low-mass slope.
        beta: High-mass slope.
        m_crit: Characteristic halo mass.
        tm_value: Matter timescale.
        tlambda_value: Dark-energy timescale.

    Returns:
        Tuple of arrays: hmf, shmr, smf, ssfr, rho_sfr, lambda_line_x.
    """
    hmf = halo_mass_function_dex(MASS_GRID, t_value, tm_value, tlambda_value)
    shmr = stellar_halo_mass_ratio(MASS_GRID, eps_n, alpha, beta, m_crit)
    smf = hmf / efficiency_derivative(MASS_GRID, alpha, beta, m_crit)
    sfr = sfr_analytic(MASS_GRID, t_value, eps_n, alpha, beta, m_crit, tm_value, tlambda_value)

    stellar_mass = shmr * MASS_GRID
    ssfr = sfr / stellar_mass

    rho_sfr = np.zeros_like(T_ARRAY, dtype=float)
    for mass_i in MASS_GRID:
        rho_sfr += drho_star_approx(mass_i, T_ARRAY, eps_n, alpha, beta, m_crit, tm_value, tlambda_value) * DLOGM

    lambda_line_x = np.asarray([tlambda_value * 2.0, tlambda_value * 2.0], dtype=float)
    return hmf, shmr, smf, ssfr, rho_sfr, lambda_line_x


# -----------------------------
# Initial model state
# -----------------------------

INITIAL_T = 13.8
INITIAL_ALPHA = 1.5
INITIAL_BETA = 0.65
INITIAL_EPS_N = 0.18
INITIAL_LOG_MCRIT = 11.8
INITIAL_MCRIT = 10**INITIAL_LOG_MCRIT

hmf0, shmr0, smf0, ssfr0, rho_sfr0, lambda_line0 = compute_curves(
    t_value=INITIAL_T,
    eps_n=INITIAL_EPS_N,
    alpha=INITIAL_ALPHA,
    beta=INITIAL_BETA,
    m_crit=INITIAL_MCRIT,
    tm_value=TM,
    tlambda_value=TLAMBDA,
)

stellar_mass0 = shmr0 * MASS_GRID

source_hmf = ColumnDataSource(data={"x": MASS_GRID, "y": hmf0})
source_shmr = ColumnDataSource(data={"x": MASS_GRID, "y": shmr0})
source_smf = ColumnDataSource(data={"x": stellar_mass0, "y": smf0})
source_ssfr = ColumnDataSource(data={"x": stellar_mass0, "y": ssfr0})
source_rho_sfr = ColumnDataSource(data={"x": T_ARRAY, "y": rho_sfr0})
source_lambda_line = ColumnDataSource(data={"x": lambda_line0, "y": np.asarray([1e-3, 1e2], dtype=float)})


# -----------------------------
# Figures
# -----------------------------

plot_hmf = make_square_log_figure("How many dark matter halos\nexist at each mass?", (1e10, 2e16), (1e-8, 1e0))
plot_hmf.line("x", "y", source=source_hmf, line_width=2, line_alpha=0.9, color=MODEL_COLOR, legend_label="Analytic model")
style_plot_for_readability(
    plot_hmf,
    x_label="Halo mass (solar masses)",
    y_label="Halo number density (per Mpc^3 per log mass)",
)

plot_shmr = make_square_log_figure("How efficiently do halos\nconvert gas into stars?", (1e10, 2e16), (1e-4, 1e0))
plot_shmr.line("x", "y", source=source_shmr, line_width=2, line_alpha=0.9, color=MODEL_COLOR, legend_label="Analytic model")
style_plot_for_readability(
    plot_shmr,
    x_label="Halo mass (solar masses)",
    y_label="Stellar-to-halo mass ratio",
)

plot_smf = make_square_log_figure("How many galaxies exist\nat each stellar mass?", (1e7, 2e13), (1e-7, 1e0))
plot_smf.line("x", "y", source=source_smf, line_width=2, line_alpha=0.9, color=MODEL_COLOR, legend_label="Analytic model")
style_plot_for_readability(
    plot_smf,
    x_label="Stellar mass (solar masses)",
    y_label="Galaxy number density (per Mpc^3 per log mass)",
    legend_location="bottom_left",
)

moustakas = read_table(
    DATA_DIR / "moustakas_z0.01_z0.20.smf",
    ["LogM", "ND", "err_plus", "err_min"],
)
moustakas["LogM"] = moustakas["LogM"] + 2.0 * np.log10(0.678 / 0.6777)
moustakas["ND"] = moustakas["ND"] * (0.6777 / 0.678) ** 3
moustakas["err_plus"] = moustakas["err_plus"] * (0.6777 / 0.678) ** 3
moustakas["err_min"] = moustakas["err_min"] * (0.6777 / 0.678) ** 3

moustakas_x = np.power(10.0, moustakas["LogM"].to_numpy(dtype=float))
moustakas_y = moustakas["ND"].to_numpy(dtype=float)
moustakas_err_plus = moustakas["err_plus"].to_numpy(dtype=float)
moustakas_err_min = moustakas["err_min"].to_numpy(dtype=float)

plot_smf.scatter(moustakas_x, moustakas_y, color=POINT_COLOR, size=4, fill_alpha=0.25, legend_label="Observed: Moustakas et al. (2013)")
add_errorbars(plot_smf, moustakas_x, moustakas_y, moustakas_err_min, moustakas_err_plus)

baldry = read_table(
    DATA_DIR / "baldry_z0.002_z0.06.smf",
    ["LogM", "ND", "err_plus", "err_min"],
)
baldry["LogM"] = baldry["LogM"] + 0.1 + 2.0 * np.log10(0.678 / 0.6777)
baldry["ND"] = baldry["ND"] * (0.6777 / 0.678) ** 3
baldry["err_plus"] = baldry["err_plus"] * (0.6777 / 0.678) ** 3
baldry["err_min"] = baldry["err_min"] * (0.6777 / 0.678) ** 3

baldry_x = np.power(10.0, baldry["LogM"].to_numpy(dtype=float))
baldry_y = baldry["ND"].to_numpy(dtype=float)
baldry_err_plus = baldry["err_plus"].to_numpy(dtype=float)
baldry_err_min = baldry["err_min"].to_numpy(dtype=float)

plot_smf.scatter(
    baldry_x,
    baldry_y,
    color=POINT_COLOR,
    size=4,
    fill_alpha=0.25,
    marker="square",
    legend_label="Observed: Baldry et al. (2012)",
)
add_errorbars(plot_smf, baldry_x, baldry_y, baldry_err_min, baldry_err_plus)

plot_ssfr = make_square_log_figure("How quickly are\ngalaxies growing?", (1e8, 2e12), (1e-2, 1e1))
plot_ssfr.line("x", "y", source=source_ssfr, line_width=2, line_alpha=0.9, color=MODEL_COLOR, legend_label="Analytic model")
style_plot_for_readability(
    plot_ssfr,
    x_label="Stellar mass (solar masses)",
    y_label="Specific star-formation rate (per Gyr)",
)

gilbank = pd.read_csv(DATA_DIR / "GB_2010.csv", names=["x", "y", "err_min", "err_plus"])
gilbank_x = gilbank["x"].to_numpy(dtype=float)
gilbank_y = gilbank["y"].to_numpy(dtype=float)
gilbank_err_min = gilbank["err_min"].to_numpy(dtype=float)
gilbank_err_plus = gilbank["err_plus"].to_numpy(dtype=float)

plot_ssfr.scatter(gilbank_x, gilbank_y, color=POINT_COLOR, size=4, fill_alpha=0.25, legend_label="Observed: Gilbank et al. (2010)")
add_errorbars(plot_ssfr, gilbank_x, gilbank_y, gilbank_err_min, gilbank_err_plus)

plot_rho_sfr = make_square_log_figure("How fast does the Universe\nform stars over time?", (0.6, 40.0), (1e-3, 1e1))
plot_rho_sfr.line([13.8, 13.8], [1e-3, 1e2], line_width=2, line_alpha=0.6, color="lightslategray", line_dash=[4, 4])
plot_rho_sfr.line(
    "x",
    "y",
    source=source_lambda_line,
    line_width=2,
    line_alpha=0.7,
    color=LAMBDA_LINE_COLOR,
    line_dash=[5, 5],
    legend_label="Lambda-dominated era marker",
)
plot_rho_sfr.line("x", "y", source=source_rho_sfr, line_width=2, line_alpha=0.9, color=MODEL_COLOR, legend_label="Analytic model")
style_plot_for_readability(
    plot_rho_sfr,
    x_label="Age of the Universe (Gyr)",
    y_label="Cosmic star-formation density (solar masses / year / Mpc^3)",
)

csfr = read_table(
    DATA_DIR / "csfrs_new.dat",
    ["z", "LogCSFR", "err_plus", "err_min"],
)
scale_factor = 1.0 / (1.0 + csfr["z"].to_numpy(dtype=float))
csfr["t"] = cosmic_time_from_scale_factor(0.7, 0.73, scale_factor)
csfr["LogCSFR"] = csfr["LogCSFR"] - np.log10(0.7 / 0.6777)
csfr["err_plus"] = np.power(10.0, csfr["LogCSFR"]) * csfr["err_plus"] * np.log(10.0)
csfr["err_min"] = np.power(10.0, csfr["LogCSFR"]) * csfr["err_min"] * np.log(10.0)

csfr_t = csfr["t"].to_numpy(dtype=float)
csfr_y = np.power(10.0, csfr["LogCSFR"].to_numpy(dtype=float))
csfr_err_min = csfr["err_min"].to_numpy(dtype=float)
csfr_err_plus = csfr["err_plus"].to_numpy(dtype=float)

plot_rho_sfr.scatter(csfr_t, csfr_y, color=POINT_COLOR, size=4, fill_alpha=0.25, legend_label="Observed cosmic SFR")
add_errorbars(plot_rho_sfr, csfr_t, csfr_y, csfr_err_min, csfr_err_plus)


# -----------------------------
# Widgets and callback
# -----------------------------

lambda_factor_slider = Slider(title="Dark-energy scaling x (Lambda = x * Lambda0)", value=1.0, start=1e-8, end=5.0, step=0.1)
time_slider = Slider(title="Universe age t (Gyr)", value=INITIAL_T, start=0.1, end=float(TLAMBDA * 2.0), step=0.1)
eps_n_slider = Slider(title="Efficiency normalization (eps_N)", value=INITIAL_EPS_N, start=0.01, end=1.0, step=0.01)
alpha_slider = Slider(title="Low-mass slope (alpha)", value=INITIAL_ALPHA, start=0.01, end=2.5, step=0.01)
beta_slider = Slider(title="High-mass slope (beta)", value=INITIAL_BETA, start=0.01, end=0.99, step=0.01)
log_mcrit_slider = Slider(title="Characteristic mass log10(m_crit / M_sun)", value=INITIAL_LOG_MCRIT, start=8.0, end=16.0, step=0.1)

slider_stylesheet = InlineStyleSheet(
        css=f"""
        .bk-slider-title {{
            color: {CONTROL_TEXT_COLOR} !important;
            font-weight: 600;
        }}

        .bk-input {{
            color: {CONTROL_TEXT_COLOR} !important;
        }}
        """
)


def update_data(attrname: str, old: float, new: float) -> None:
    """Recompute model curves when sliders change.

    Args:
        attrname: Bokeh callback attribute name.
        old: Previous slider value.
        new: New slider value.
    """
    del attrname, old, new

    tlambda_new = np.sqrt(3.0 / (C_MPC_GYR**2 * (lambda_factor_slider.value * LAMBDA0) ** 2))

    end_time = min(float(tlambda_new * 2.0), 40.0)
    time_slider.end = end_time
    if time_slider.value > end_time:
        time_slider.value = end_time

    m_crit_new = 10 ** log_mcrit_slider.value

    hmf, shmr, smf, ssfr, rho_sfr, lambda_line_x = compute_curves(
        t_value=time_slider.value,
        eps_n=eps_n_slider.value,
        alpha=alpha_slider.value,
        beta=beta_slider.value,
        m_crit=m_crit_new,
        tm_value=TM,
        tlambda_value=float(tlambda_new),
    )

    stellar_mass = shmr * MASS_GRID

    source_hmf.data = {"x": MASS_GRID, "y": hmf}
    source_shmr.data = {"x": MASS_GRID, "y": shmr}
    source_smf.data = {"x": stellar_mass, "y": smf}
    source_ssfr.data = {"x": stellar_mass, "y": ssfr}
    source_rho_sfr.data = {"x": T_ARRAY, "y": rho_sfr}
    source_lambda_line.data = {"x": lambda_line_x, "y": np.asarray([1e-3, 1e2], dtype=float)}


for widget in [
    lambda_factor_slider,
    time_slider,
    eps_n_slider,
    alpha_slider,
    beta_slider,
    log_mcrit_slider,
]:
    widget.stylesheets = [slider_stylesheet]
    widget.on_change("value", update_data)


controls = column(
    Div(
        text="""
        <div style='font-size: 0.92rem; line-height: 1.45;'>
          <strong>How to read these plots</strong><br>
          Blue lines are model predictions. Turquoise points are observed data from the literature.
          Move the sliders to see how assumptions change the predictions.
        </div>
        """
    ),
    lambda_factor_slider,
    time_slider,
    eps_n_slider,
    alpha_slider,
    beta_slider,
    log_mcrit_slider,
    sizing_mode="stretch_width",
    width=PLOT_SIZE,
    styles={
        "background-color": CONTROL_BG_COLOR,
        "border": f"1px solid {CONTROL_BORDER_COLOR}",
        "border-radius": "10px",
        "padding": "12px",
    },
)

plot_row_1 = row(plot_hmf, plot_shmr, spacing=PLOT_GAP, sizing_mode="fixed", width=PLOT_GRID_WIDTH, height=PLOT_SIZE)
plot_row_2 = row(plot_smf, plot_ssfr, spacing=PLOT_GAP, sizing_mode="fixed", width=PLOT_GRID_WIDTH, height=PLOT_SIZE)
plot_row_3 = row(plot_rho_sfr, spacing=PLOT_GAP, sizing_mode="fixed", width=PLOT_GRID_WIDTH, height=PLOT_SIZE)

plots_grid = column(
    plot_row_1,
    plot_row_2,
    plot_row_3,
    sizing_mode="fixed",
    width=PLOT_GRID_WIDTH,
    height=PLOT_GRID_HEIGHT,
    spacing=PLOT_GAP,
)

layout = column(
    controls,
    plots_grid,
    sizing_mode="stretch_width",
    spacing=22,
)

curdoc().theme = built_in_themes["light_minimal"]
curdoc().add_root(layout)
curdoc().title = "Analytic Universe Explorer"
