interface RadioOption {
  value: string;
  label: string;
}

interface RadioQuestionProps {
  question?: string;
  questionNumber?: string;
  options: RadioOption[];
  selectedValue?: string;
  name: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
}

export default function RadioQuestion({
  question,
  questionNumber,
  options,
  selectedValue,
  name,
  onChange,
  readOnly = true,
}: RadioQuestionProps) {
  const hasHeader = questionNumber && question;

  if (readOnly) {
    return (
      <div className="space-y-2">
        {hasHeader && (
          <p className="font-normal text-foreground text-sm text-left">
            {questionNumber}) {question}
          </p>
        )}
        <div className={`${hasHeader ? 'ml-4' : ''} space-y-1.5`}>
          {options.map((option) => {
            const isSelected = selectedValue === option.value;
            return (
              <div
                key={option.value}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm border transition-colors ${
                  isSelected
                    ? 'bg-accent/10 border-accent/30 text-accent font-medium'
                    : 'border-transparent text-foreground/50'
                }`}
              >
                <span
                  className={`inline-block w-3 h-3 rounded-full border-2 shrink-0 ${
                    isSelected ? 'border-accent bg-accent' : 'border-foreground/30'
                  }`}
                />
                {option.label}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <fieldset>
      {hasHeader && (
        <legend className="font-normal text-foreground text-sm text-left mb-3">
          {questionNumber}) {question}
        </legend>
      )}
      <div className={`${hasHeader ? 'ml-4' : ''} space-y-2`}>
        {options.map((option) => {
          const isSelected = selectedValue === option.value;
          return (
            <label
              key={option.value}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? 'bg-accent/10 border-accent shadow-sm'
                  : 'border-default-200 hover:border-default-400 hover:bg-default-50'
              }`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={isSelected}
                onChange={() => onChange?.(option.value)}
                className="sr-only"
              />
              <span
                className={`inline-flex items-center justify-center w-5 h-5 rounded-full border-2 shrink-0 transition-colors ${
                  isSelected ? 'border-accent bg-accent' : 'border-default-300'
                }`}
              >
                {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
              </span>
              <span
                className={`text-sm ${isSelected ? 'font-medium text-accent' : 'text-foreground'}`}
              >
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
