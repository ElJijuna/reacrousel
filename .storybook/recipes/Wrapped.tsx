import type { ReactNode } from 'react';
import { createContext, useContext, useState } from 'react';
import type { CarouselPaginationSlotProps } from '../../src';
import { Carousel, useCarousel, useCarouselSlide } from '../../src';
import { useDemoProgress } from '../demo-controls';
import './wrapped.css';

const categories = [
  {
    id: 'supermarkets',
    name: 'Supermercados',
    share: 29,
    transactions: 146,
    amount: 'S/ 24,960',
    month: 'Diciembre',
    profile: 'Estratega de la despensa',
    description: 'Llenas el carrito con método y casi nunca te falta algo en casa.',
    icon: 'M3 4h2l2 11h11l3-8H6M9 20h.01M17 20h.01',
  },
  {
    id: 'restaurants',
    name: 'Restaurantes',
    share: 24,
    transactions: 98,
    amount: 'S/ 18,240',
    month: 'Octubre',
    profile: 'Paladar viajero',
    description: 'Tu agenda gira alrededor de la próxima mesa reservada.',
    icon: 'M5 3v7m3-7v7m-6-7v7c0 3 6 3 6 0m-3 3v8m13 0V3c-5 0-5 10 0 10',
  },
  {
    id: 'transport',
    name: 'Transporte',
    share: 14,
    transactions: 182,
    amount: 'S/ 10,640',
    month: 'Agosto',
    profile: 'Siempre en movimiento',
    description: 'Taxis, combustible y pasajes: tu año tuvo ruedas.',
    icon: 'M5 17H3v-6l3-6h12l3 6v6h-2M5 17h14M6 11h12M7 15h.01M17 15h.01M5 17v3m14-3v3',
  },
  {
    id: 'health',
    name: 'Salud',
    share: 9,
    transactions: 34,
    amount: 'S/ 6,840',
    month: 'Marzo',
    profile: 'Cuidado primero',
    description: 'Pones tu bienestar y el de los tuyos por delante.',
    icon: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  },
  {
    id: 'shopping',
    name: 'Compras',
    share: 8,
    transactions: 51,
    amount: 'S/ 6,080',
    month: 'Noviembre',
    profile: 'Cazador de ofertas',
    description: 'Sabes lo que quieres y cuándo conviene comprarlo.',
    icon: 'M5 7h14l2 14H3zM8 7V5a4 4 0 0 1 8 0v2',
  },
  {
    id: 'entertainment',
    name: 'Entretenimiento',
    share: 7,
    transactions: 42,
    amount: 'S/ 5,320',
    month: 'Julio',
    profile: 'Alma de la fiesta',
    description: 'Cine, música y salidas: tu año tuvo banda sonora.',
    icon: 'M9 18V5l12-2v13M9 5v4l12-2M9 18c0 4-6 4-6 1s6-4 6-1m12-2c0 4-6 4-6 1s6-4 6-1',
  },
  {
    id: 'services',
    name: 'Servicios',
    share: 5,
    transactions: 36,
    amount: 'S/ 3,800',
    month: 'Enero',
    profile: 'Maestro del orden',
    description: 'Cuentas al día y cero sobresaltos a fin de mes.',
    icon: 'M8 3v6m8-6v6M5 9h14v3a7 7 0 0 1-14 0zm7 10v3',
  },
  {
    id: 'travel',
    name: 'Viajes',
    share: 4,
    transactions: 12,
    amount: 'S/ 3,040',
    month: 'Febrero',
    profile: 'Maleta siempre lista',
    description: 'Tu año se midió más en destinos que en meses.',
    icon: 'm3 10 7 2 4 9 3-1-1-8 5-5c3-3 0-5-2-3l-6 5-8-2z',
  },
] as const;
type Category = (typeof categories)[number];
type Kind = 'intro' | 'menu' | 'reveal' | 'ranking' | 'month' | 'profile' | 'share';
const kinds: Kind[] = ['intro', 'menu', 'reveal', 'ranking', 'month', 'profile', 'share'];
const names = [
  'Tu año',
  'Tus rubros',
  'El resultado',
  'El ranking',
  'Tu mes',
  'Tu perfil',
  'Para compartir',
];
const WrappedActions = createContext({ close: () => {}, menu: () => {}, canAdvance: true });

const Icon = ({ path, size = 22 }: { path: string; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={path} />
  </svg>
);
const Decor = ({ kind }: { kind: Kind }) => (
  <div className={`wrapped-decor wrapped-decor--${kind}`} aria-hidden="true">
    <span className="wrapped-orbit wrapped-orbit--outer" />
    <span className="wrapped-orbit wrapped-orbit--inner" />
    {kind === 'intro' && <span className="wrapped-year">2026</span>}
    {kind === 'profile' && <span className="wrapped-profile-mark">↗</span>}
  </div>
);

const WrappedChrome = ({ page, pageCount, goTo, autoPlayState }: CarouselPaginationSlotProps) => {
  const progress = useDemoProgress(autoPlayState);
  const { previous, next, isPlaying, pause, play, canGoPrevious, canGoNext } = useCarousel();
  const actions = useContext(WrappedActions);
  const staticPage = page < 2 || page === 6;
  return (
    <div className={`wrapped-chrome wrapped-tone--${kinds[page]}`}>
      <nav className="wrapped-segments" aria-label="Historias del resumen">
        {names.slice(0, pageCount).map((name, index) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-current={index === page ? 'step' : undefined}
            onClick={() => goTo(index)}
            className="wrapped-segment"
          >
            <span>
              <i
                style={{
                  transform: `scaleX(${index < page || (index === page && staticPage) ? 1 : index === page ? progress : 0})`,
                }}
              />
            </span>
          </button>
        ))}
      </nav>
      <header className="wrapped-header">
        <span className="wrapped-brand">
          <b>Titulo</b>
          <span>WRAPPED / 2026</span>
        </span>
        <div className="wrapped-header__actions">
          <button
            type="button"
            className="wrapped-icon-button"
            aria-label={isPlaying ? 'Pausar historias' : 'Reanudar historias'}
            onClick={isPlaying ? pause : play}
          >
            <Icon path={isPlaying ? 'M8 5v14M16 5v14' : 'm8 4 12 8-12 8z'} size={18} />
          </button>
          <button
            type="button"
            className="wrapped-icon-button"
            aria-label="Cerrar resumen"
            onClick={actions.close}
          >
            <Icon path="m6 6 12 12M18 6 6 18" size={18} />
          </button>
        </div>
      </header>
      <div className="wrapped-chrome__space" />
      <footer className="wrapped-navigation">
        <button
          type="button"
          className="wrapped-icon-button"
          disabled={!canGoPrevious}
          aria-label="Historia anterior"
          onClick={() => previous()}
        >
          <Icon path="m14 6-6 6 6 6" />
        </button>
        <span>
          {String(page + 1).padStart(2, '0')} <i>/</i> {String(pageCount).padStart(2, '0')}
        </span>
        <button
          type="button"
          className="wrapped-icon-button"
          disabled={!canGoNext || !actions.canAdvance}
          aria-label="Siguiente historia"
          onClick={() => next()}
        >
          <Icon path="m10 6 6 6-6 6" />
        </button>
      </footer>
    </div>
  );
};
const StorySlide = ({
  kind,
  index,
  children,
}: {
  kind: Kind;
  index: number;
  children: ReactNode;
}) => {
  const { isActive } = useCarouselSlide(index);
  return (
    <section className={`wrapped-slide wrapped-slide--${kind}`} data-active={isActive}>
      <Decor kind={kind} />
      <div className="wrapped-content">{children}</div>
    </section>
  );
};
const Eyebrow = ({ children }: { children: ReactNode }) => (
  <p className="wrapped-eyebrow wrapped-rise">{children}</p>
);
const ShareCard = ({ category }: { category: Category }) => (
  <div className="wrapped-share-card">
    <span>Titulo / 2026</span>
    <p>Mi rubro estrella</p>
    <h3>{category.name}</h3>
    <strong>{category.share}%</strong>
    <p>{category.profile}</p>
    <small>¿Y el tuyo? #Titulo</small>
  </div>
);
const downloadCard = (category: Category) => {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="#be123c"/><g fill="white" font-family="Arial,sans-serif" text-anchor="middle"><text x="540" y="240" font-size="32" letter-spacing="5">Titulo / 2026</text><text x="540" y="600" font-size="42">Mi rubro estrella</text><text x="540" y="730" font-size="76" font-weight="bold">${category.name}</text><text x="540" y="1110" font-size="280" font-weight="bold">${category.share}%</text><text x="540" y="1320" font-size="42">${category.profile}</text><text x="540" y="1710" font-size="32">¿Y el tuyo? #Titulo</text></g></svg>`;
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `wrapped-2026-${category.id}.svg`;
  link.click();
  URL.revokeObjectURL(url);
};

export const WrappedDemo = ({ interval = 6000 }: { interval?: number }) => {
  const [page, setPage] = useState(0);
  const [category, setCategory] = useState<Category | null>(null);
  const [closed, setClosed] = useState(false);
  const [hideAmount, setHideAmount] = useState(true);
  const selected = category ?? categories[1];
  const restart = () => {
    setPage(0);
    setCategory(null);
    setClosed(false);
  };
  return (
    <div className="wrapped-layout">
      <aside className="wrapped-introduction">
        <a className="wrapped-wordmark" href="./?path=/story/carousel--basic" target="_top">
          <span />
          reacrousel
        </a>
        <div>
          <p className="wrapped-kicker">RECIPES / 01</p>
          <h1>
            Un año.
            <br />
            Muchas historias.
          </h1>
          <p className="wrapped-description">
            Un Wrapped bancario, contado a tu ritmo. El mismo carousel, con un sistema visual
            completamente propio.
          </p>
          <div className="wrapped-feature-tags">
            <span>7 pantallas</span>
            <span>8 rubros</span>
            <span>React + DOM</span>
          </div>
        </div>
        <div className="wrapped-recipe-note">
          <span className="wrapped-note-mark">↗</span>
          <div>
            <strong>Tu marca pone el diseño.</strong>
            <p>
              reacrousel pone la navegación y el reloj. El progreso se pausa al pasar el cursor o
              enfocar controles.
            </p>
          </div>
        </div>
        <p className="wrapped-demo-label">Inspirado en banking-app / wrapped · Datos de ejemplo</p>
      </aside>
      <div className="wrapped-player-area">
        <div className="wrapped-player">
          {closed ? (
            <div className="wrapped-closed">
              <span className="wrapped-eyebrow">Titulo / 2026</span>
              <h2>
                Un año para
                <br />
                recordar.
              </h2>
              <p>Siempre puedes volver a descubrirlo.</p>
              <button type="button" onClick={restart}>
                Volver a empezar <span aria-hidden="true">↗</span>
              </button>
            </div>
          ) : (
            <WrappedActions.Provider
              value={{
                close: () => setClosed(true),
                menu: () => setPage(1),
                canAdvance: page !== 1 || category !== null,
              }}
            >
              <Carousel
                page={page}
                onPageChanged={setPage}
                autoPlay={page >= 2 && page < 6}
                interval={interval}
                slideHeight="fill"
                style={{ height: '100%' }}
                components={{ Pagination: WrappedChrome }}
                slots={{ pagination: 'overlay' }}
                paginationPlacement="top"
                paginationInset={16}
                paginationStyle={{ height: 'calc(100% - 32px)', pointerEvents: 'none' }}
                accessibilityLabel="Titulo: tu año en rubros"
                pageLabel={(index) => names[index] ?? 'Historia'}
                statusLabel={(index) => `Historia ${index + 1}: ${names[index]}`}
              >
                <StorySlide kind="intro" index={0}>
                  <div className="wrapped-intro-copy">
                    <Eyebrow>Resumen 2026</Eyebrow>
                    <h2 className="wrapped-display wrapped-rise">
                      Tu año
                      <br />
                      en rubros.
                    </h2>
                    <p className="wrapped-lead wrapped-rise">
                      Doce meses, una sola tarjeta. Descubre a dónde se fue tu año, rubro por rubro.
                    </p>
                    <button type="button" className="wrapped-primary" onClick={() => setPage(1)}>
                      Empezar <Icon path="M4 12h16m-6-6 6 6-6 6" size={18} />
                    </button>
                  </div>
                </StorySlide>
                <StorySlide kind="menu" index={1}>
                  <Eyebrow>Elige un rubro</Eyebrow>
                  <h2 className="wrapped-title wrapped-rise">
                    ¿Qué rubro
                    <br />
                    quieres descubrir?
                  </h2>
                  <div className="wrapped-categories">
                    {categories.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={category?.id === item.id}
                        onClick={(event) => {
                          setCategory(item);
                          setPage(2);
                          event.currentTarget.blur();
                        }}
                      >
                        <Icon path={item.icon} />
                        <span>{item.name}</span>
                      </button>
                    ))}
                  </div>
                  <p className="wrapped-hint">Elige un rubro para continuar</p>
                </StorySlide>
                {category && (
                  <StorySlide kind="reveal" index={2}>
                    <Eyebrow>El resultado</Eyebrow>
                    <h2 className="wrapped-title wrapped-rise">
                      {selected.name}
                      <br />
                      en tu año…
                    </h2>
                    <div className="wrapped-result wrapped-rise">
                      <strong>
                        {selected.share}
                        <span>%</span>
                      </strong>
                      <p>de tu gasto con tarjeta</p>
                    </div>
                    <p className="wrapped-lead wrapped-rise">
                      {selected.share === 29
                        ? 'Tu rubro número 1 del año.'
                        : `Puesto ${categories.indexOf(selected) + 1} de 8 entre tus rubros.`}
                    </p>
                  </StorySlide>
                )}
                {category && (
                  <StorySlide kind="ranking" index={3}>
                    <Eyebrow>Así se repartió tu año</Eyebrow>
                    <h2 className="wrapped-title wrapped-rise">
                      Tu gasto,
                      <br />
                      por rubro.
                    </h2>
                    <ol className="wrapped-ranking">
                      {categories.map((item) => (
                        <li key={item.id} data-selected={item.id === selected.id}>
                          <div>
                            <span>
                              {item.name}
                              {item.id === selected.id && <small>tu elección</small>}
                            </span>
                            <b>{item.share}%</b>
                          </div>
                          <div className="wrapped-ranking__rail">
                            <i style={{ width: `${(item.share / 29) * 100}%` }} />
                          </div>
                        </li>
                      ))}
                    </ol>
                  </StorySlide>
                )}
                {category && (
                  <StorySlide kind="month" index={4}>
                    <Eyebrow>{selected.name} en detalle</Eyebrow>
                    <h2 className="wrapped-display wrapped-rise">{selected.month}</h2>
                    <p className="wrapped-lead">fue tu mes más fuerte.</p>
                    <div className="wrapped-month-stat wrapped-rise">
                      <strong>{selected.transactions}</strong>
                      <span>
                        compras con tu tarjeta
                        <br />
                        durante el año
                      </span>
                    </div>
                    <button
                      type="button"
                      className="wrapped-amount"
                      aria-label={hideAmount ? 'Mostrar monto' : 'Ocultar monto'}
                      onClick={() => setHideAmount((value) => !value)}
                    >
                      <Icon
                        path={
                          hideAmount
                            ? 'm3 3 18 18M10 10a3 3 0 0 0 4 4M9 5c7-2 12 7 12 7a18 18 0 0 1-4 4M6 6c-2 1-5 6-5 6s6 10 14 6'
                            : 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
                        }
                      />
                      <span>
                        {hideAmount ? 'Monto oculto' : `${selected.amount} en todo el año`}
                      </span>
                    </button>
                  </StorySlide>
                )}
                {category && (
                  <StorySlide kind="profile" index={5}>
                    <div className="wrapped-profile-copy">
                      <Eyebrow>Tu perfil 2026</Eyebrow>
                      <p className="wrapped-lead">Este año fuiste</p>
                      <h2 className="wrapped-display wrapped-rise">{selected.profile}</h2>
                      <p className="wrapped-lead wrapped-rise">{selected.description}</p>
                    </div>
                  </StorySlide>
                )}
                {category && (
                  <StorySlide kind="share" index={6}>
                    <Eyebrow>Para tus historias</Eyebrow>
                    <h2 className="wrapped-title wrapped-rise">Comparte tu año.</h2>
                    <ShareCard category={selected} />
                    <button
                      type="button"
                      className="wrapped-primary"
                      onClick={() => downloadCard(selected)}
                    >
                      Descargar mi resumen{' '}
                      <Icon path="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" size={18} />
                    </button>
                    <button
                      type="button"
                      className="wrapped-text-button"
                      onClick={() => setPage(1)}
                    >
                      Elegir otro rubro
                    </button>
                  </StorySlide>
                )}
              </Carousel>
            </WrappedActions.Provider>
          )}
        </div>
        <p className="wrapped-player-caption">
          <span />{' '}
          {closed
            ? 'Tu historia sigue aquí'
            : `${names[page]} · ${page < 2 || page === 6 ? 'Avanza a tu ritmo' : 'Reproducción automática'}`}
        </p>
      </div>
    </div>
  );
};
