import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  Eye,
  HeartHandshake,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { FAMILY_SECRET_QUESTIONS } from '../data/frenchWords';
import type { ExifReport } from '../types';
import { cleanPhotoViaCanvas, formatBytes, inspectPhotoFile } from '../utils/exifCleaner';

interface ModulePhotosTracesProps {
  tracesChecked: Record<string, boolean>;
  onToggleTrace: (id: string) => void;
  familySecretHint: string;
  onChangeFamilySecretHint: (value: string) => void;
}

const PUBLIC_TRACES_CHECKLIST = [
  {
    id: 'trace-search',
    title: 'Rechercher votre nom + votre ville sur un moteur de recherche',
    detail:
      'Tapez « Prénom Nom + votre ville » entre guillemets pour voir ce qu’un inconnu trouve facilement sur vous (annuaire, vieilles pages, profils publics).',
  },
  {
    id: 'trace-pseudo',
    title: 'Éviter d’utiliser le même pseudonyme partout',
    detail:
      'Si vous utilisez le même pseudo sur un forum, un site d’annonces et un réseau social, il devient facile de recouper vos informations.',
  },
  {
    id: 'trace-friends',
    title: 'Masquer votre liste d’amis et votre date de naissance',
    detail:
      'Sur les réseaux sociaux, réglez la visibilité de votre liste d’amis et de votre année de naissance sur « Moi uniquement » afin d’éviter les usurpations de compte.',
  },
  {
    id: 'trace-games',
    title: 'Ne pas répondre aux petits jeux personnels sur les réseaux',
    detail:
      'Les questionnaires du style « Quel était le nom de votre premier animal ? » ou « Votre rue d’enfance ? » servent souvent à deviner vos questions secrètes.',
  },
  {
    id: 'trace-emails',
    title: 'Séparer vos adresses mail selon l’usage',
    detail:
      'Gardez une adresse sérieuse pour la banque, les impôts et la santé, et une autre pour les magasins en ligne, concours et lettres d’information.',
  },
  {
    id: 'trace-photos',
    title: 'Retirer la position GPS avant de publier une photo en ligne',
    detail:
      'Sur les sites de petites annonces ou forums publics, utilisez le nettoyeur ci-dessus pour ne pas révéler l’adresse exacte de votre domicile.',
  },
];

export function ModulePhotosTraces({
  tracesChecked,
  onToggleTrace,
  familySecretHint,
  onChangeFamilySecretHint,
}: ModulePhotosTracesProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [report, setReport] = useState<ExifReport | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [cleaning, setCleaning] = useState(false);
  const [cleanedResult, setCleanedResult] = useState<{
    downloadName: string;
    sizeBytes: number;
  } | null>(null);

  const [questionIndex, setQuestionIndex] = useState(0);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileSelected = async (file: File | null) => {
    if (!file) return;
    setInspectError(null);
    setCleanedResult(null);

    if (!file.type.startsWith('image/')) {
      setInspectError('Veuillez choisir un fichier image (JPEG, PNG ou WebP).');
      return;
    }

    try {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const result = await inspectPhotoFile(file);
      setSelectedFile(file);
      setPreviewUrl(result.previewUrl);
      setReport(result.report);
    } catch (err) {
      setInspectError(
        err instanceof Error ? err.message : 'Impossible d’analyser cette photo sur cet appareil.',
      );
    }
  };

  const handleCleanAndDownload = async () => {
    if (!selectedFile) return;
    setCleaning(true);
    setInspectError(null);
    try {
      const cleaned = await cleanPhotoViaCanvas(selectedFile);
      const url = URL.createObjectURL(cleaned.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = cleaned.downloadName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setCleanedResult({
        downloadName: cleaned.downloadName,
        sizeBytes: cleaned.sizeBytes,
      });
    } catch (err) {
      setInspectError(
        err instanceof Error ? err.message : 'Erreur lors du nettoyage de la photo.',
      );
    } finally {
      setCleaning(false);
    }
  };

  const handleResetPhoto = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setReport(null);
    setCleanedResult(null);
    setInspectError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleNextQuestion = () => {
    setQuestionIndex((prev) => (prev + 1) % FAMILY_SECRET_QUESTIONS.length);
  };

  return (
    <section aria-labelledby="photos-heading" className="space-y-6">
      {/* 1. Local Photo Cleaner */}
      <div className="cs-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1.5">
          <h2 id="photos-heading" className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Camera className="w-6 h-6 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
            Nettoyeur de photos (effacer les infos cachées)
          </h2>
          <p className="text-[15px] sm:text-base" style={{ color: 'var(--cs-text-muted)' }}>
            Une photo prise au téléphone contient souvent le lieu exact (GPS), l’heure et le modèle d’appareil.
            Nettoyez-la en un geste avant de l’envoyer ou de la publier.
          </p>
        </div>

        <div
          className="rounded-xl p-4 flex items-center gap-3 text-sm sm:text-[15px] font-medium"
          style={{
            backgroundColor: 'var(--cs-safe-bg)',
            border: '1px solid var(--cs-safe-border)',
            color: 'var(--cs-safe-text)',
          }}
        >
          <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>Votre photo n’est jamais envoyée sur Internet. Tout se passe sur votre appareil.</span>
        </div>

        {/* File Picker */}
        <input
          ref={fileInputRef}
          id="photo-upload-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => handleFileSelected(e.target.files?.[0] ?? null)}
          className="sr-only"
        />

        {!report ? (
          <label
            htmlFor="photo-upload-input"
            className="cs-focus flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--cs-surface-subtle)',
              borderColor: 'var(--cs-border-strong)',
            }}
          >
            <Upload className="w-8 h-8" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-base sm:text-lg font-bold">Choisir une photo sur cet appareil</p>
              <p className="text-sm" style={{ color: 'var(--cs-text-muted)' }}>
                Formats acceptés : JPEG, PNG ou WebP
              </p>
            </div>
          </label>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
            {/* Preview */}
            <div className="md:col-span-5 space-y-3">
              {previewUrl && (
                <div
                  className="rounded-xl overflow-hidden border"
                  style={{ borderColor: 'var(--cs-border)', backgroundColor: 'var(--cs-surface-subtle)' }}
                >
                  <img
                    src={previewUrl}
                    alt="Aperçu de la photo sélectionnée pour nettoyage"
                    className="w-full max-h-72 object-contain mx-auto"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={handleResetPhoto}
                className="cs-focus w-full min-h-[48px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  backgroundColor: 'var(--cs-surface-subtle)',
                  border: '1px solid var(--cs-border)',
                  color: 'var(--cs-text)',
                }}
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                Choisir une autre photo
              </button>
            </div>

            {/* Metadata inspection & Clean CTA */}
            <div className="md:col-span-7 space-y-4">
              <div className="cs-subtle rounded-xl p-4 space-y-2.5">
                <h3 className="font-bold text-base">Informations lues dans ce fichier</h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm sm:text-[15px]">
                  <div>
                    <dt style={{ color: 'var(--cs-text-muted)' }}>Nom du fichier</dt>
                    <dd className="font-semibold break-all">{report.fileName}</dd>
                  </div>
                  <div>
                    <dt style={{ color: 'var(--cs-text-muted)' }}>Dimensions et taille</dt>
                    <dd className="font-semibold font-mono-clear">
                      {report.width} × {report.height} px · {formatBytes(report.fileSizeBytes)}
                    </dd>
                  </div>
                  <div>
                    <dt style={{ color: 'var(--cs-text-muted)' }}>Appareil photo</dt>
                    <dd className="font-semibold">
                      {report.cameraMake || report.cameraModel
                        ? [report.cameraMake, report.cameraModel].filter(Boolean).join(' ')
                        : 'Non renseigné'}
                    </dd>
                  </div>
                  <div>
                    <dt style={{ color: 'var(--cs-text-muted)' }}>Date de prise de vue</dt>
                    <dd className="font-semibold font-mono-clear">
                      {report.dateTaken ?? 'Non renseignée'}
                    </dd>
                  </div>
                </dl>

                {/* GPS presence highlight */}
                <div
                  className="mt-3 rounded-xl p-3.5 flex items-start gap-2.5 text-sm sm:text-[15px]"
                  style={{
                    backgroundColor: report.hasGps ? 'var(--cs-danger-bg)' : 'var(--cs-surface)',
                    border: `1px solid ${report.hasGps ? 'var(--cs-danger-border)' : 'var(--cs-border)'}`,
                    color: report.hasGps ? 'var(--cs-danger-text)' : 'var(--cs-text)',
                  }}
                >
                  <MapPin className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">
                      {report.hasGps
                        ? 'Position géographique (GPS) présente dans la photo'
                        : report.extraNotes.includes('lecture-impossible')
                          ? 'Ce format ne permet pas de lire la position : nettoyez par précaution'
                          : 'Aucune position GPS trouvée dans cette photo'}
                    </p>
                    <p className="text-sm" style={{ color: report.hasGps ? 'var(--cs-danger-text)' : 'var(--cs-text-muted)' }}>
                      {report.gpsSummary ??
                        (report.hasExif
                          ? 'D’autres informations cachées (appareil, date ou logiciel) sont présentes et seront effacées.'
                          : 'Vous pouvez tout de même la ré-enregistrer proprement par précaution.')}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={cleaning}
                onClick={handleCleanAndDownload}
                className="cs-focus w-full min-h-[54px] px-5 rounded-xl text-base font-semibold text-white inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: 'var(--cs-accent)' }}
              >
                <Download className="w-5 h-5" aria-hidden="true" />
                {cleaning ? 'Nettoyage en cours…' : 'Nettoyer et télécharger la photo propre'}
              </button>

              {cleanedResult && (
                <div
                  role="status"
                  className="rounded-xl p-4 flex items-start gap-3 text-sm sm:text-[15px]"
                  style={{
                    backgroundColor: 'var(--cs-safe-bg)',
                    border: '1px solid var(--cs-safe-border)',
                    color: 'var(--cs-safe-text)',
                  }}
                >
                  <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-bold">Photo nettoyée et téléchargée !</p>
                    <p>
                      Le fichier <strong className="font-mono-clear">{cleanedResult.downloadName}</strong> (
                      {formatBytes(cleanedResult.sizeBytes)}) ne contient plus aucune donnée cachée ni position GPS.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {inspectError && (
          <div
            role="alert"
            className="rounded-xl p-4 text-sm sm:text-[15px]"
            style={{
              backgroundColor: 'var(--cs-danger-bg)',
              border: '1px solid var(--cs-danger-border)',
              color: 'var(--cs-danger-text)',
            }}
          >
            {inspectError}
          </div>
        )}
      </div>

      {/* 2. Public Traces Checklist + 3. Family Secret Word Workshop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 cs-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Eye className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
              Contrôle de mes traces publiques
            </h3>
            <p className="text-[15px]" style={{ color: 'var(--cs-text-muted)' }}>
              6 gestes simples pour limiter ce qu’un inconnu peut trouver sur vous en ligne.
            </p>
          </div>

          <div className="space-y-2.5">
            {PUBLIC_TRACES_CHECKLIST.map((item) => {
              const checked = Boolean(tracesChecked[item.id]);
              return (
                <label
                  key={item.id}
                  className="cs-focus flex items-start gap-3 p-3.5 rounded-xl cursor-pointer min-h-[54px]"
                  style={{
                    backgroundColor: checked ? 'var(--cs-safe-bg)' : 'var(--cs-surface-subtle)',
                    border: `1px solid ${checked ? 'var(--cs-safe-border)' : 'var(--cs-border)'}`,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleTrace(item.id)}
                    className="mt-1 w-5 h-5 accent-[#1D4ED8] shrink-0"
                  />
                  <span className="space-y-0.5">
                    <span className={`block font-semibold text-[15px] ${checked ? 'line-through opacity-80' : ''}`}>
                      {item.title}
                    </span>
                    <span className="block text-sm leading-relaxed" style={{ color: 'var(--cs-text-muted)' }}>
                      {item.detail}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Family Secret Word Workshop */}
        <div className="lg:col-span-5 cs-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 shrink-0" style={{ color: 'var(--cs-accent-text)' }} aria-hidden="true" />
              Atelier « Mot secret de famille »
            </h3>
            <p className="text-[15px] leading-relaxed" style={{ color: 'var(--cs-text-muted)' }}>
              Pour déjouer l’arnaque du « Maman, j’ai cassé mon téléphone, fais-moi un virement », convenez simplement à
              l’oral avec vos proches d’un mot ou d’une question personnelle que vous seuls connaissez. Si quelqu’un ne
              sait pas répondre, c’est un imposteur.
            </p>
          </div>

          <div className="cs-subtle rounded-xl p-4 space-y-3">
            <p className="text-sm font-semibold" style={{ color: 'var(--cs-accent-text)' }}>
              Idée de question familiale :
            </p>
            <p className="text-base font-semibold leading-snug">
              « {FAMILY_SECRET_QUESTIONS[questionIndex]} »
            </p>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="cs-focus min-h-[48px] px-4 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              style={{
                backgroundColor: 'var(--cs-surface)',
                border: '1px solid var(--cs-border)',
                color: 'var(--cs-text)',
              }}
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Autre idée de question
            </button>
          </div>

          <div className="space-y-2 pt-1">
            <label htmlFor="family-secret-hint" className="block text-sm font-semibold">
              Mémo personnel de notre question choisie (facultatif)
            </label>
            <input
              id="family-secret-hint"
              type="text"
              value={familySecretHint}
              onChange={(e) => onChangeFamilySecretHint(e.target.value)}
              placeholder="Ex. Question sur le chat de mamie (ne pas noter la réponse)"
              className="cs-input w-full min-h-[48px] rounded-xl px-4 text-[15px]"
            />
            <p className="text-xs sm:text-sm" style={{ color: 'var(--cs-text-muted)' }}>
              Enregistré uniquement sur cet appareil. Conseil : notez seulement le thème de la question, gardez la
              réponse en tête.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
