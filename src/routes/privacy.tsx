import { Link } from "react-router-dom";
import { ArrowLeft, CloudHail } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-6">
        <Link to="/" className="flex items-center gap-2">
          <CloudHail className="h-7 w-7 text-primary" />
          <span className="text-lg font-semibold tracking-tight">Grandine Live</span>
        </Link>
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Home
        </Link>
      </header>
      <main className="mx-auto max-w-2xl px-5 pb-20 prose prose-invert prose-sm">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Privacy Policy</h1>
        <p className="mt-2 text-muted-foreground text-sm">Ultimo aggiornamento: giugno 2026</p>

        <div className="mt-8 space-y-6 text-sm text-muted-foreground">
          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">1. Dati raccolti</h2>
            <p>Grandine Live raccoglie i seguenti dati:</p>
            <ul className="mt-2 space-y-1 list-disc list-inside">
              <li><strong className="text-foreground">Posizione geografica</strong> — solo su consenso esplicito, usata per mostrare il meteo locale. Non viene trasmessa a server esterni.</li>
              <li><strong className="text-foreground">Account (email)</strong> — se scegli di registrarti, per gestire le notifiche e lo stato Pro.</li>
              <li><strong className="text-foreground">Preferenze locali</strong> — città salvate, unità temperatura, tema: memorizzate solo sul dispositivo.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">2. API di terze parti</h2>
            <ul className="mt-2 space-y-1 list-disc list-inside">
              <li><strong className="text-foreground">Open-Meteo</strong> — dati meteo, privacy policy: open-meteo.com/en/terms</li>
              <li><strong className="text-foreground">RainViewer</strong> — immagini radar, privacy policy: rainviewer.com/privacy.html</li>
              <li><strong className="text-foreground">Google AdMob</strong> — pubblicità (versione gratuita), privacy policy: policies.google.com/privacy</li>
              <li><strong className="text-foreground">Supabase</strong> — autenticazione e database, privacy policy: supabase.com/privacy</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">3. Pubblicità</h2>
            <p>La versione gratuita mostra banner pubblicitari tramite Google AdMob. Acquistando <strong className="text-foreground">Grandine Live Pro</strong> (€2,99 una tantum) la pubblicità viene rimossa definitivamente.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">4. Diritti dell'utente</h2>
            <p>Puoi richiedere la cancellazione del tuo account e di tutti i dati associati scrivendo a: <a href="mailto:privacy@grandinelive.it" className="text-primary hover:underline">privacy@grandinelive.it</a></p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">5. Minori</h2>
            <p>Grandine Live non è destinata a utenti di età inferiore ai 13 anni e non raccoglie consapevolmente dati da minori.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">6. Contatti</h2>
            <p>Per qualsiasi domanda: <a href="mailto:privacy@grandinelive.it" className="text-primary hover:underline">privacy@grandinelive.it</a></p>
          </section>
        </div>
      </main>
    </div>
  );
}
