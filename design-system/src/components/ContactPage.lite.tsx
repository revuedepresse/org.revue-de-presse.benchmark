type ContactPageProps = {
  email?: string;
};

export default function ContactPage(props: ContactPageProps) {
  return (
    <article class="rdp-document rdp-contact-page">
      <h1>Nous contacter</h1>
      <p>
        Il est possible de prendre contact avec nous à l'adresse suivante&nbsp;:
        <br />
        <a
          class="rdp-contact-page__email"
          href={`mailto:${props.email ?? 'contact@revue-de-presse.org'}`}
        >
          {props.email ?? 'contact@revue-de-presse.org'}
        </a>
      </p>
      <style>{`

        .rdp-contact-page__email { color: var(--color-brand); }
      `}</style>
    </article>
  );
}
