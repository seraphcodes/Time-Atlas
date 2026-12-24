import Nav from '../home/Nav'
import Footer from '../site/Footer'
import { LEVELS, intro, ledger, next, sources, stops, thenNow } from './athens-page'
import dawnWebp from '../site/img/athens-dawn.webp'
import dawnJpg from '../site/img/athens-dawn.jpg'
import dawnSmall from '../site/img/athens-dawn-s.webp'
import gateSmall from '../site/img/athens-open-s.webp'
import then from '../site/img/athens-then.webp'
import today from '../site/img/athens-now.webp'

const ROOT = '../../'
const ENTER = ROOT + 'experience/athens-430-bc/'

function Mark({ level, children }) {
  return (
    <span className="mark">
      <i className={`mark-dot is-${level}`} aria-hidden="true" />
      <span><b>{LEVELS[level]}</b>{children ? <>. {children}</> : null}</span>
    </span>
  )
}

export default function AthensPage() {
  return (
    <div className="gz">
      <div className="backdrop" aria-hidden="true">
        <picture>
          <source media="(max-width: 700px)" srcSet={dawnSmall} type="image/webp" />
          <source srcSet={dawnWebp} type="image/webp" />
          <img src={dawnJpg} alt="" draggable="false" />
        </picture>
      </div>

      <Nav root={ROOT} />

      <main id="main">
        <section className="gz-top">
          <nav className="crumbs" aria-label="Breadcrumb">
            <a href={ROOT + 'explore/'}>Explore</a><span aria-hidden="true">/</span><span aria-current="page">Athens</span>
          </nav>

          <div className="gz-grid">
            <aside className="gz-card glass" aria-labelledby="gz-h">
              <img className="gz-card-img" src={gateSmall} alt="The Acropolis from the west in 3D: the ramp, the marble gate and the Parthenon behind it." width="800" height="450" />
              <div className="gz-card-body">
                <p className="gz-date">{intro.date} <span aria-hidden="true">/</span> {intro.region}</p>
                <h1 id="gz-h">{intro.place}</h1>
                <a className="btn gz-enter" href={ENTER}>{intro.cta}</a>
                <p className="gz-note">{intro.note}</p>
                <dl className="gz-facts">
                  {intro.facts.map(([k, v]) => (
                    <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                  ))}
                </dl>
              </div>
            </aside>

            <div className="gz-story">
              <p className="gz-lead">{intro.lead}</p>
              <p className="gz-sub">{intro.part}</p>

              <h2>From the air to the street.</h2>
              <p className="gz-sub">Scrolling takes you down in four steps, then the city is yours. Each stop says how sure we are of what you see.</p>

              <ol className="stops">
                {stops.map((s, i) => (
                  <li key={s.title} className="stop">
                    <span className="stop-n glass" aria-hidden="true">{i + 1}</span>
                    <div className="stop-body">
                      <h3>{s.title}</h3>
                      <p>{s.text}</p>
                      {s.marks.length > 0 && (
                        <ul className="marks">
                          {s.marks.map(([level, why]) => (
                            <li key={why}><Mark level={level}>{why}</Mark></li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                ))}
              </ol>

              <h2>Then and now.</h2>
              <div className="pair">
                <figure className="glass">
                  <img src={then} alt="Our 3D reconstruction of the Parthenon in 430 BC, painted in blue, red and gold, with people round an altar." width="1600" height="900" loading="lazy" />
                  <figcaption><b>{thenNow.then.label}</b>{thenNow.then.text}</figcaption>
                </figure>
                <figure className="glass">
                  <img src={today} alt="Our model of the same place today: the standing columns of the Parthenon without roof or colour, and the modern city beyond." width="1600" height="900" loading="lazy" />
                  <figcaption><b>{thenNow.now.label}</b>{thenNow.now.text}</figcaption>
                </figure>
              </div>
              <p className="gz-credit">Both pictures are stills from our own 3D model. Neither is a photograph.</p>
            </div>
          </div>
        </section>

        <section className="paper" aria-labelledby="ledger-h">
          <div className="paper-in">
            <h2 id="ledger-h">The evidence ledger.</h2>
            <p className="paper-lead">What the experience shows, how sure we are, and where it comes from.</p>
            <ul className="key" aria-label="What the three marks mean">
              <li><Mark level="documented">Backed by excavation or a surviving text</Mark></li>
              <li><Mark level="inferred">Scholars’ best reading of the evidence</Mark></li>
              <li><Mark level="invented">Added by us so the scene works</Mark></li>
            </ul>

            <table className="ledger">
              <thead>
                <tr><th scope="col">What you see</th><th scope="col">How sure</th><th scope="col">Where it comes from</th></tr>
              </thead>
              <tbody>
                {ledger.map(([claim, level, source]) => (
                  <tr key={claim}>
                    <th scope="row">{claim}</th>
                    <td><Mark level={level} /></td>
                    <td>{source}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3>Sources</h3>
            <ul className="sources">
              {sources.map((s) => <li key={s}>{s}</li>)}
            </ul>
            <p className="paper-note">We opened the open-access pages, plans and excavation reports in the first part of this list. The books and articles in the second part are the standard works behind the statements; we know them through summaries and did not check them page by page. Treat this as careful, not peer-reviewed.</p>
          </div>
        </section>

        <section className="gz-end" aria-labelledby="end-h">
          <h2 id="end-h">Now walk into it.</h2>
          <a className="btn" href={ENTER}>{intro.cta}</a>
          <div className="gz-next glass">
            <span className="gz-next-ring" aria-hidden="true">{next.place[0]}</span>
            <p><span>{next.status}</span><b>{next.place}, {next.date}</b>145 years earlier.</p>
            <a className="btn btn-ghost" href={ROOT + next.href}>Read the Babylon guide</a>
          </div>
        </section>
      </main>

      <Footer root={ROOT} />
    </div>
  )
}
