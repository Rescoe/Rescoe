import questions from "../../../../../public/faq/faq.json";
export default function FAQPage() {
  return (
    <article className="reading">
      <span className="eyebrow">Association　/　FAQ</span>
      <h1>Questions fréquentes</h1>
      {questions.map(({ question, answer }, index) => (
        <details key={index}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
      <a href="/association/contact">Contacter l’association →</a>
    </article>
  );
}
