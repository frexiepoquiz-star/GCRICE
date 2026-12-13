// Only details you have filled in (src/data/siteInfo.js) are shown.
export default function Contact({ info }) {
  const phoneLink = info.phone ? 'tel:' + info.phone.replace(/[^\d+]/g, '') : ''
  const chatLink = info.messengerUrl || info.facebookUrl
  const hasAnything = info.address || info.phone || info.hours || info.facebookUrl || info.messengerUrl

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="section__head">
          <h2>Contact and store information</h2>
        </div>

        {!hasAnything ? (
          <div className="empty">
            <h3>Store details coming soon</h3>
            <p>The address, contact number and business hours will be added here.</p>
          </div>
        ) : (
          <div className="contact">
            <dl className="contact__list">
              {info.address && (<div><dt>Store address</dt><dd>{info.address}</dd></div>)}
              {info.phone && (<div><dt>Contact number</dt><dd><a href={phoneLink}>{info.phone}</a></dd></div>)}
              {info.hours && (<div><dt>Business hours</dt><dd>{info.hours}</dd></div>)}
              {info.facebookUrl && (
                <div><dt>Facebook page</dt><dd><a href={info.facebookUrl} target="_blank" rel="noopener noreferrer">Visit our page</a></dd></div>
              )}
            </dl>
            <div className="contact__actions">
              {info.phone && <a className="btn btn--green" href={phoneLink}>Call the store</a>}
              {chatLink && (
                <a className="btn btn--outline" href={chatLink} target="_blank" rel="noopener noreferrer">
                  {info.messengerUrl ? 'Message us on Messenger' : 'Open Facebook page'}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
