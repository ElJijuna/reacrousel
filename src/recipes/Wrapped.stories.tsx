import type { Meta, StoryObj } from '@storybook/react';
import { WrappedDemo } from '../../.storybook/recipes/Wrapped';

const meta = {
  title: 'Recipes/Wrapped',
  component: WrappedDemo,
  args: { interval: 6000 },
  parameters: {
    docs: {
      description: {
        component:
          'Recreación DOM de modules/wrapped de banking-app: intro, ocho rubros, resultado, ranking, mes, perfil y tarjeta descargable. Datos locales de demostración y composición tipográfica con formas geométricas. Todo el tema pertenece al implementador y vive en .storybook; no se publica con reacrousel. El progreso segmentado consume el reloj real de autoplay. Hover, foco y reduced motion pausan la reproducción.',
      },
    },
  },
} satisfies Meta<typeof WrappedDemo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const YearInReview: Story = { name: 'Titulo' };
