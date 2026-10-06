import React, { useState, useEffect } from 'react';
import { Check, Calculator, Sparkles, RotateCcw } from 'lucide-react';
import { Modal } from '../Common/Modal';
import { MathRenderer } from './MathRenderer';

interface MathFormulaModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (formula: string) => void;
  initialValue?: string;
  title?: string;
}

interface SymbolGroup {
  label: string;
  items: { display: string; code: string; title: string }[];
}

const SYMBOL_GROUPS: SymbolGroup[] = [
  {
    label: 'Cơ bản',
    items: [
      { display: 'a/b', code: '\\frac{a}{b}', title: 'Phân số' },
      { display: '√x', code: '\\sqrt{x}', title: 'Căn bậc hai' },
      { display: 'ⁿ√x', code: '\\sqrt[n]{x}', title: 'Căn bậc n' },
      { display: 'x²', code: 'x^{2}', title: 'Số mũ / Lũy thừa' },
      { display: 'x₁', code: 'x_{1}', title: 'Chỉ số dưới' },
      { display: '±', code: '\\pm', title: 'Cộng trừ' },
      { display: '×', code: '\\times', title: 'Dấu nhân' },
      { display: '÷', code: '\\div', title: 'Dấu chia' },
      { display: '·', code: '\\cdot', title: 'Dấu chấm nhân' },
      { display: '≠', code: '\\neq', title: 'Khác' },
      { display: '≈', code: '\\approx', title: 'Xấp xỉ' },
      { display: '≤', code: '\\leq', title: 'Nhỏ hơn hoặc bằng' },
      { display: '≥', code: '\\geq', title: 'Lớn hơn hoặc bằng' },
      { display: '∞', code: '\\infty', title: 'Vô cực' },
    ],
  },
  {
    label: 'Đại số & Tập hợp',
    items: [
      { display: '∈', code: '\\in', title: 'Thuộc' },
      { display: '∉', code: '\\notin', title: 'Không thuộc' },
      { display: '⊂', code: '\\subset', title: 'Tập con' },
      { display: '∪', code: '\\cup', title: 'Hợp' },
      { display: '∩', code: '\\cap', title: 'Giao' },
      { display: '∅', code: '\\emptyset', title: 'Tập rỗng' },
      { display: 'ℝ', code: '\\mathbb{R}', title: 'Tập số thực ℝ' },
      { display: 'ℤ', code: '\\mathbb{Z}', title: 'Tập số nguyên ℤ' },
      { display: 'ℕ', code: '\\mathbb{N}', title: 'Tập số tự nhiên ℕ' },
      { display: 'ℚ', code: '\\mathbb{Q}', title: 'Tập số hữu tỉ ℚ' },
      { display: '|x|', code: '|x|', title: 'Giá trị tuyệt đối' },
      { display: '[a; b]', code: '[a; b]', title: 'Đoạn' },
      { display: '(a; b)', code: '(a; b)', title: 'Khoảng' },
      { display: '{ hệ PT }', code: '\\begin{cases} x + y = 1 \\\\ x - y = 0 \\end{cases}', title: 'Hệ phương trình' },
    ],
  },
  {
    label: 'Hình học & Lượng giác',
    items: [
      { display: 'π', code: '\\pi', title: 'Số Pi' },
      { display: 'α', code: '\\alpha', title: 'Alpha' },
      { display: 'β', code: '\\beta', title: 'Beta' },
      { display: 'θ', code: '\\theta', title: 'Theta' },
      { display: 'Δ', code: '\\Delta', title: 'Delta' },
      { display: '°', code: '^\\circ', title: 'Độ (°)' },
      { display: 'u⃗', code: '\\vec{u}', title: 'Véc tơ' },
      { display: 'AB⃗', code: '\\vec{AB}', title: 'Véc tơ AB' },
      { display: '∠ABC', code: '\\widehat{ABC}', title: 'Góc ABC' },
      { display: '∥', code: '\\parallel', title: 'Song song' },
      { display: '⊥', code: '\\perp', title: 'Vuông góc' },
      { display: 'sin', code: '\\sin x', title: 'Hàm sin' },
      { display: 'cos', code: '\\cos x', title: 'Hàm cos' },
      { display: 'tan', code: '\\tan x', title: 'Hàm tan' },
    ],
  },
  {
    label: 'Giải tích',
    items: [
      { display: "f'(x)", code: "f'(x)", title: 'Đạo hàm' },
      { display: '∫ dx', code: '\\int f(x)\\,dx', title: 'Tích phân bất định' },
      { display: '∫ₐᵇ', code: '\\int_{a}^{b} f(x)\\,dx', title: 'Tích phân xác định' },
      { display: 'lim', code: '\\lim_{x \\to 0} f(x)', title: 'Giới hạn' },
      { display: 'lim →∞', code: '\\lim_{x \\to +\\infty} f(x)', title: 'Giới hạn vô cực' },
      { display: '∑', code: '\\sum_{i=1}^{n} x_i', title: 'Tổng sigma' },
      { display: 'logₐ(b)', code: '\\log_a(b)', title: 'Logarit cơ số a' },
      { display: 'ln(x)', code: '\\ln(x)', title: 'Logarit tự nhiên' },
    ],
  },
];

export const MathFormulaModal: React.FC<MathFormulaModalProps> = ({
  isOpen,
  onClose,
  onInsert,
  initialValue = '',
  title = 'Soạn thảo & Chèn công thức toán',
}) => {
  const [formula, setFormula] = useState(initialValue);
  const [activeTab, setActiveTab] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      setFormula(initialValue || '');
    }
  }, [isOpen, initialValue]);

  const handleAppendSymbol = (code: string) => {
    setFormula((prev) => (prev ? `${prev} ${code}` : code));
  };

  const handleClear = () => {
    setFormula('');
  };

  const handleConfirm = () => {
    const trimmed = formula.trim();
    if (!trimmed) {
      onClose();
      return;
    }
    // Auto format with $...$ for inline LaTeX if not already enclosed
    let finalCode = trimmed;
    if (
      !finalCode.includes('<math') &&
      !finalCode.startsWith('$') &&
      !finalCode.startsWith('\\(')
    ) {
      finalCode = `$${finalCode}$`;
    }
    onInsert(finalCode);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="2xl">
      <div className="space-y-4">
        {/* Categories Tab */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
          {SYMBOL_GROUPS.map((grp, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveTab(idx)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === idx
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {grp.label}
            </button>
          ))}
        </div>

        {/* Symbols Grid */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 p-2 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-200/80 dark:border-slate-800">
          {SYMBOL_GROUPS[activeTab].items.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAppendSymbol(item.code)}
              title={`${item.title} (${item.code})`}
              className="flex flex-col items-center justify-center p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40 transition-all text-xs font-mono font-medium text-slate-800 dark:text-slate-200 shadow-2xs hover:scale-105 active:scale-95 cursor-pointer"
            >
              <span className="text-sm font-semibold mb-0.5 text-indigo-600 dark:text-indigo-400">
                {item.display}
              </span>
              <span className="text-[10px] text-slate-400 truncate max-w-full">
                {item.title}
              </span>
            </button>
          ))}
        </div>

        {/* Input Textarea */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Calculator className="h-4 w-4 text-indigo-600" />
              Mã công thức (LaTeX / TeX):
            </label>
            {formula && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Xóa trắng
              </button>
            )}
          </div>
          <textarea
            rows={3}
            value={formula}
            onChange={(e) => setFormula(e.target.value)}
            placeholder="Nhập hoặc bấm chọn ký hiệu bên trên. Ví dụ: \frac{-b \pm \sqrt{\Delta}}{2a}"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-hidden resize-none shadow-2xs"
          />
        </div>

        {/* Live Math Preview Area */}
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/30 dark:bg-indigo-950/20 p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-2">
            <Sparkles className="h-4 w-4" />
            Xem trước công thức hiển thị:
          </div>
          <div className="min-h-12 flex items-center justify-center p-2 bg-white dark:bg-slate-900 rounded-lg border border-indigo-100 dark:border-indigo-900/40 text-base">
            {formula.trim() ? (
              <MathRenderer content={formula} />
            ) : (
              <span className="text-xs text-slate-400 italic">
                (Chưa có nội dung công thức để xem trước)
              </span>
            )}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!formula.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-indigo-500 disabled:opacity-50 transition-all cursor-pointer"
          >
            <Check className="h-4 w-4" />
            Chèn vào đáp án
          </button>
        </div>
      </div>
    </Modal>
  );
};
