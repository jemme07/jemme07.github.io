''' Present an interactive function explorer with slider widgets.
Use the ``bokeh serve`` command to run the example by executing:

    bokeh serve analytic_model.py

at your command prompt. Then navigate to the URL:

    http://localhost:5006/analytic_model

in your browser.
'''

import numpy as np
import astropy.cosmology as cosmology
from astropy import units as u
from astropy import constants
import pandas as pd
from pathlib import Path

from bokeh.io import curdoc
from bokeh.layouts import row, column, gridplot
from bokeh.models import ColumnDataSource, Span
from bokeh.models.widgets import Slider, TextInput
from bokeh.plotting import figure
from scipy import stats
from scipy import special

DATA_DIR = Path(__file__).resolve().parent / 'data'

H0 = 67.77
Om0 = 0.307
Ob0 = 0.04825
fb = Ob0 / Om0

Planck = cosmology.FlatLambdaCDM(H0=H0, Om0=Om0, Ob0=Ob0, Tcmb0=0.0*u.K)
cosmo_model = cosmology.FlatLambdaCDM(H0=H0, Om0=Om0, Ob0=Ob0, Tcmb0=0.0*u.K)
rho = (Planck.critical_density(0).to(u.Msun * u.Mpc ** -3) * Planck.Om0).value

G = constants.G.to(u.Mpc ** 3 * u.Msun ** (-1) * u.Gyr ** (-2)).value
c = constants.c.to(u.Mpc * u.Gyr ** -1).value

# tm = 1 / ((H0 * u.km * u.s ** -1 * u.Mpc ** -1).to(u.Gyr ** -1).value * np.sqrt(Om0))

tm = np.sqrt(3 / (8 * np.pi * G * rho))
tlambda0 = 1 / ((H0 * u.km * u.s ** -1 * u.Mpc ** -1).to(u.Gyr ** -1).value * np.sqrt(1 - Om0))
lambda0 = np.sqrt(3 / (c ** 2 * tlambda0 ** 2))
fac = 1
lambda_val = fac * lambda0
tlambda = np.sqrt(3 / (c ** 2 * lambda_val ** 2))


M0 = 1e12
S = 3.98
gamma = 0.3
S0 = S / (M0 ** -gamma)


def eps(epsN, mass, alpha, beta, mcrit):

    fac = 2 * epsN * fb * ((mass / mcrit) ** beta + (mass / mcrit) ** - alpha) ** -1

    return fac


def eps_der(mass, alpha, beta, mcrit):

    A = 1 + alpha
    B = 1 + (mass / mcrit) ** (alpha + beta)
    C = special.hyp2f1(1, (1 + alpha)/(alpha + beta), 1 + (1 + alpha)/(alpha + beta), - (mass / mcrit) ** (alpha + beta))

    return A / (B * C)


def dn_dM_approx_dex(mass, t, tm=26.0399, tlambda=17.3317):

    S = S0 * mass ** - gamma
    
    A = 81.5919 * rho / S ** (1./2) / t ** (2./3) / tm ** (4./3) / mass ** 2.
    B = 1. + (0.1590 * (t/tlambda) ** 2.) - (0.01125 * (t/tlambda) ** 4.)
    C = -232382. / S / t ** (4./3) / tm ** (8./3) 
    D = 1. + (0.3182 * (t/tlambda) ** 2.) + (0.0028 * (t/tlambda) ** 4.)

    return A * B * np.exp(C * D) * mass * np.log(10)


def SHMR(m, epsN, alpha, beta, mcrit):

    A = 2 * epsN * fb * (mass / mcrit) ** alpha
    B = special.hyp2f1(1, (1 + alpha)/(alpha + beta), 1 + (1 + alpha)/(alpha + beta), - (mass / mcrit) ** (alpha + beta))
    C = 1 + alpha
    fac = A * B / C

    return fac


def SFR_analytic(mass, t, epsN, alpha, beta, mcrit, tm=26.0399, tlambda=17.3317):

    gamma = 0.3
    S0 = 3.98

    A = 5.666e14 / np.sqrt(S0) / t ** (5./3) / tm ** (4./3)
    B = (1 - 0.3182 * (t / tlambda) ** 2. + 0.0563 * (t / tlambda) ** 4.)
    
    eps_star = eps(epsN, mass, alpha, beta, mcrit)
    sfr = eps_star * A * B * (mass / 1e12) ** (gamma/2 + 1)
    sfr_real = sfr * in_situ(mass, mcrit) / (1 - 0.42)
    return sfr_real


def in_situ_s(mass, mcrit):

    if mass >= mcrit:
        return (mass / mcrit) ** (-.3)
    else:
        return 1.0


in_situ = np.vectorize(in_situ_s)


def drho_star_approx(mass, t, epsN, alpha, beta, mcrit, tm=26.0399, tlambda=17.3317):

    S = S0 * mass ** - gamma
    fac = eps(epsN, mass, alpha, beta, mcrit)
    
    A = 46230.9 * rho / S / t ** (7./3) / tm ** (8./3)  # / M
    B = 1. - (0.1590 * (t/tlambda)**2.) - (0.0056 * (t/tlambda)**4.)
    C = -232382. / S / t**(4./3) / tm**(8./3) 
    D = 1. + (0.3182 * (t/tlambda)**2.) + (0.0028 * (t/tlambda)**4.)

    rhosfr = fac * A * B * np.exp(C * D) / 1e9  # To yrs
    rhosfr = rhosfr * np.log(10) * in_situ(mass, mcrit) / (1 - 0.42)
    return rhosfr


def t_a(h, omega_L, a):
    
    h_gyrs = h * u.km * u.s ** -1 * u.Mpc ** -1
    h_gyrs *= 100
    h_gyrs = h_gyrs.to(u.Gyr ** -1)
    
    if omega_L == 0:
        return (1. / h_gyrs) * (2. / 3) * a**(3. / 2)
    else:
        omega_m = 1 - omega_L
        return (1. / h_gyrs) * (2. / 3) * omega_L ** (-1. / 2) * np.log((omega_L ** (1. / 2) * a ** (3. / 2) + (omega_L * a ** 3 + omega_m) ** (1. / 2)) / omega_m ** (1. / 2))


t = 13.8
alpha = 1.5
beta = 0.65
epsN = 0.18
log_mcrit = 11.8
mcrit = 10 ** log_mcrit

# Set up data

dlogm = 0.1
logM_array = np.arange(6, 16.5, dlogm)
mass = np.power(10, logM_array)

hmf = dn_dM_approx_dex(mass, t, tm, tlambda)
shmr = SHMR(mass, epsN, alpha, beta, mcrit)
smf = 1 / eps_der(mass, alpha, beta, mcrit) * hmf
sfr = SFR_analytic(mass, t, epsN, alpha, beta, mcrit, tm, tlambda)
stellar_mass = shmr * mass

y0 = hmf

x1 = mass
y1 = shmr

x2 = stellar_mass
y2 = smf

x3 = stellar_mass
y3 = sfr / stellar_mass

t_array = np.logspace(-2, np.log10(40), int(1e2))

rho_sfr_approx = 0
for mass_i in mass:
    rho_sfr_approx += drho_star_approx(mass_i, t_array, epsN, alpha, beta, mcrit, tm, tlambda) * dlogm

x4 = t_array
y4 = rho_sfr_approx

x5 = [tlambda * 2, tlambda * 2]
y5 = [1e-3, 1e2]

source0 = ColumnDataSource(data=dict(x=x1, y=y0))
source1 = ColumnDataSource(data=dict(x=x1, y=y1))
source2 = ColumnDataSource(data=dict(x=x2, y=y2))
source3 = ColumnDataSource(data=dict(x=x3, y=y3))
source4 = ColumnDataSource(data=dict(x=x4, y=y4))
source5 = ColumnDataSource(data=dict(x=x5, y=y5))

# Set up plot 
plot0 = figure(height=400, width=400, title="Halo mass function",
               tools="crosshair,save", x_axis_type="log", 
               y_axis_type="log", x_range=[1e10, 2e16], y_range=[1e-8, 1e0], toolbar_location="above", output_backend="webgl")

plot0.line('x', 'y', source=source0, line_width=3, line_alpha=0.6)

plot0.xaxis.axis_label = "Halo Mass  [M_sun]"
plot0.yaxis.axis_label = "dn/dlog(Halo Mass)  [cMpc^-3 dex^-1]"

plot1 = figure(height=400, width=400, title="Stellar-Halo mass ratio",
               tools="crosshair,save", x_axis_type="log", 
               y_axis_type="log", x_range=[1e10, 2e16], y_range=[1e-4, 1], toolbar_location="above", output_backend="webgl")

plot1.line('x', 'y', source=source1, line_width=3, line_alpha=0.6)

plot1.xaxis.axis_label = "Halo Mass  [M_sun]"
plot1.yaxis.axis_label = "Stellar Mass / Halo Mass"

plot2 = figure(height=400, width=400, title="Stellar mass function",
               tools="crosshair,save", x_axis_type="log", 
               y_axis_type="log", x_range=[1e7, 2e13], y_range=[1e-7, 1e0], toolbar_location="above", output_backend="webgl")

# Plot data
data = pd.read_csv(DATA_DIR / 'moustakas_z0.01_z0.20.smf', sep=r'\s+', comment='#', names=['LogM', 'ND', 'err_plus', 'err_min'])
z = 0.105
a = 1 / (1 + z)

h_paper = 0.678
omega_L_paper = 0.693

data.LogM = data.LogM + 2 * np.log10(h_paper / 0.6777)
data.ND = data.ND * (0.6777 / h_paper) ** 3
data.err_plus = data.err_plus * (0.6777 / h_paper) ** 3
data.err_min = data.err_min * (0.6777 / h_paper) ** 3

plot2.circle(np.power(10, data.LogM), data.ND, color='darkturquoise', size=5, fill_alpha=0.2, legend_label='Moustakas et al. (2013)')

# create the coordinates for the errorbars
err_xs = []
err_ys = []
for x, y, yerr_min, yerr_plus in zip(np.power(10, data.LogM), data.ND, data.err_min, data.err_plus):
    err_xs.append((x, x))
    err_ys.append((y - yerr_min, y + yerr_plus))
plot2.multi_line(err_xs, err_ys, color='darkturquoise', line_alpha=0.5)


data = pd.read_csv(DATA_DIR / 'baldry_z0.002_z0.06.smf', sep=r'\s+', comment='#', names=['LogM', 'ND', 'err_plus', 'err_min'])
z = 0.031
a = 1 / (1 + z)

h_paper = 0.678
omega_L_paper = 0.693

data.LogM = data.LogM + .1 + 2 * np.log10(h_paper / 0.6777)
data.ND = data.ND * (0.6777 / h_paper) ** 3
data.err_plus = data.err_plus * (0.6777 / h_paper) ** 3
data.err_min = data.err_min * (0.6777 / h_paper) ** 3
plot2.square(np.power(10, data.LogM), data.ND, color='darkturquoise', size=5, fill_alpha=0.2, legend_label='Baldry et al. (2012)')

# create the coordinates for the errorbars
err_xs = []
err_ys = []
for x, y, yerr_min, yerr_plus in zip(np.power(10, data.LogM), data.ND, data.err_min, data.err_plus):
    err_xs.append((x, x))
    err_ys.append((y - yerr_min, y + yerr_plus))
plot2.multi_line(err_xs, err_ys, color='darkturquoise', line_alpha=0.5)

plot2.legend.location = "bottom_left"

plot2.line('x', 'y', source=source2, line_width=3, line_alpha=0.6)

plot2.xaxis.axis_label = "Stellar Mass  [M_sun]"
plot2.yaxis.axis_label = "dn/dlog(Stellar Mass)  [cMpc^-3 dex^-1]"


plot3 = figure(height=400, width=400, title="sSFR",
               tools="crosshair,save", x_axis_type="log", 
               y_axis_type="log", x_range=[1e8, 2e12], y_range=[1e-2, 1e1], toolbar_location="above", output_backend="webgl")

data = pd.read_csv(DATA_DIR / 'GB_2010.csv', names=['x', 'y', 'err_min', 'err_plus'])

plot3.circle(data.x, data.y, color='darkturquoise', size=5, fill_alpha=0.2, legend_label='Gilbank et al. (2010)')
err_xs = []
err_ys = []
for x, y, yerr_min, yerr_plus in zip(data.x, data.y, data.err_min, data.err_plus):
    err_xs.append((x, x))
    err_ys.append((y - yerr_min, y + yerr_plus))
plot3.multi_line(err_xs, err_ys, color='darkturquoise', line_alpha=0.5)

plot3.line('x', 'y', source=source3, line_width=3, line_alpha=0.6)

plot3.xaxis.axis_label = "Stellar Mass  [M_sun]"
plot3.yaxis.axis_label = "sSFR    [Gyr^-1]"

plot4 = figure(height=400, width=400, title="rho_SFR",
               tools="crosshair,save", x_axis_type="log", 
               y_axis_type="log", x_range=[0.6, 40], y_range=[1e-3, 1e1], toolbar_location="above", output_backend="webgl")

plot4.line([13.8, 13.8], [1e-3, 1e2], line_width=3, line_alpha=0.6, color='lightslategray', line_dash=[4, 4])

plot4.line('x', 'y', source=source5, line_width=2, line_alpha=0.6, color='darkorchid', line_dash=[5, 5])

data = pd.read_csv(DATA_DIR / 'csfrs_new.dat', sep=r'\s+', comment='#', names=['z', 'LogCSFR', 'err_plus', 'err_min'])
data['a'] = 1 / (1 + data.z)
h_paper = 0.7
omega_L_paper = 1 - 0.27
data['t'] = t_a(h_paper, omega_L_paper, data.a).values
data.LogCSFR = data.LogCSFR - np.log10(h_paper / 0.6777)  # Correct for cosmology
data.err_plus = np.power(10, data.LogCSFR) * data.err_plus * np.log(10)
data.err_min = np.power(10, data.LogCSFR) * data.err_min * np.log(10)

plot4.circle(data.t, np.power(10, data.LogCSFR), color='darkturquoise', size=5, fill_alpha=0.2)
err_xs = []
err_ys = []
for x, y, yerr_min, yerr_plus in zip(data.t, np.power(10, data.LogCSFR), data.err_min, data.err_plus):
    err_xs.append((x, x))
    err_ys.append((y - yerr_min, y + yerr_plus))
plot4.multi_line(err_xs, err_ys, color='darkturquoise', line_alpha=0.5)

plot4.line('x', 'y', source=source4, line_width=3, line_alpha=0.6)

plot4.xaxis.axis_label = "Age of the Universe  [Gyr]"
plot4.yaxis.axis_label = "rho_SFR    [M_sun^ yr^-1 cMpc^-3]"

#####################

# Set up widgets
# H0_slider = Slider(title="H0", value=67.7, start=40, end=100, step=0.1) 
l_factor_slider = Slider(title="x, where Lambda = x * Lambda0", value=1, start=1e-8, end=5, step=0.1)
t_slider = Slider(title="t", value=t, start=0.1, end=tlambda * 2, step=0.1)
epsN_slider = Slider(title="eps_N", value=epsN, start=0.01, end=1, step=0.01)
alpha_slider = Slider(title="alpha", value=alpha, start=0.01, end=2.5, step=0.01)
beta_slider = Slider(title="beta", value=beta, start=0.01, end=0.99, step=0.01)
log_mcrit_slider = Slider(title="log10(m_crit)", value=log_mcrit, start=8, end=16, step=0.1)


def update_data(attrname, old, new):

    global cosmo_model, rho

    tm_new = tm
    lambda_val = l_factor_slider.value * lambda0
    tlambda_new = np.sqrt(3 / (c ** 2 * lambda_val ** 2))

    #####################################################################
    #  This needs to be used in case x > 2, where lambda = x * lambda0  #
    #####################################################################
    end_time = tlambda_new * 2
    if end_time > 40:
        end_time = 40
    t_slider.end = end_time

    if t_slider.value > end_time:
        t_slider.value = end_time
    # vline = Span(location=tlambda_new * 2, dimension='height', line_color='red', line_width=3)
    # plot4.add_layout(vline)
    #####################################################################

    t_new = t_slider.value
    epsN_new = epsN_slider.value
    alpha_new = alpha_slider.value
    beta_new = beta_slider.value
    log_mcrit_new = log_mcrit_slider.value
    mcrit_new = 10 ** log_mcrit_new

    # Generate the new curves

    hmf = dn_dM_approx_dex(mass, t_new, tm_new, tlambda_new)
    shmr = SHMR(mass, epsN_new, alpha_new, beta_new, mcrit_new)
    smf = 1 / eps_der(mass, alpha_new, beta_new, mcrit_new) * hmf
    sfr = SFR_analytic(mass, t_new, epsN_new, alpha_new, beta_new, mcrit_new, tm_new, tlambda_new)
    stellar_mass = shmr * mass  

    y0 = hmf    

    x1 = mass
    y1 = shmr   

    x2 = stellar_mass
    y2 = smf    

    x3 = stellar_mass
    y3 = sfr / stellar_mass

    rho_sfr_approx = 0
    for mass_i in mass:
        rho_sfr_approx += drho_star_approx(mass_i, t_array, epsN_new, alpha_new, beta_new, mcrit_new, tm_new, tlambda_new) * dlogm   

    x4 = t_array
    y4 = rho_sfr_approx

    x5 = [tlambda_new * 2, tlambda_new * 2]

    source0.data = dict(x=x1, y=y0)
    source1.data = dict(x=x1, y=y1)
    source2.data = dict(x=x2, y=y2)
    source3.data = dict(x=x3, y=y3)
    source4.data = dict(x=x4, y=y4)
    source5.data = dict(x=x5, y=y5)


for w in [l_factor_slider, t_slider, epsN_slider, alpha_slider, beta_slider, log_mcrit_slider]:
    w.on_change('value', update_data)


# Set up layouts and add to document
inputs = column(l_factor_slider, t_slider, epsN_slider, alpha_slider, beta_slider, log_mcrit_slider)

grid = gridplot([[inputs, plot0, plot1], [plot2, plot3, plot4]], merge_tools=False)
curdoc().add_root(grid)
curdoc().title = "SBT_model"
