import type { Meta, StoryObj } from '@storybook/react-webpack5';
import PaintCanvas from '../PaintCanvas.tsx';

/**
 * PaintCanvas は描画機能を提供するメインコンポーネントです。
 * - ペン、矩形、円、直線の描画
 * - 図形の選択と移動
 * - 保存・読み込み機能
 * - 青を基調としたMUIデザイン
 */
const meta: Meta<typeof PaintCanvas> = {
  title: 'Components/PaintCanvas',
  component: PaintCanvas,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: '青を基調としたMUIデザインのペイントツールです。ペン、図形描画、選択・移動、保存・読み込み機能を提供します。',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * 基本的なペイントツールの表示
 */
export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: 'デフォルトの状態のペイントツールです。すべての機能が利用可能です。',
      },
    },
  },
};