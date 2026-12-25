# Стиль TypeScript для клиента, сервера и тестов

- Используй strict, без any. Проверяй внешние данные из unknown. Импортируй типы через import type.
- Объявляй функции стрелками через const. Экспортируй по имени. Для обязательного default export Next.js экспортируй именованную константу по умолчанию.
- Пиши русский JSDoc для каждого компонента, хука, функции и сложной константы. Объясняй назначение, ограничения и побочные эффекты. Сложные обработчики выноси в именованные стрелочные функции.
- Принимай props одним типизированным объектом. Деструктурируй внутри тела компонента. Сохраняй generic-параметры.
- Именуй файлы и папки в kebab-case, компоненты и типы в PascalCase, функции и переменные в camelCase, константы в UPPER_SNAKE_CASE.
- Вынеси типы и интерфейсы в *.types.ts, константы в *.constants.ts, чистые помощники в *.utils.ts, схемы в *.schema.ts, хуки в use-*.ts. Создавай файлы по необходимости.
- Используй два пробела, двойные кавычки, точки с запятой. Разделяй пустой строкой группы импортов, соседние JSX-элементы одного уровня, объявления const и let, вызовы хуков и следующие инструкции. Отделяй завершённые блоки if/else от следующей инструкции. Сохраняй связку } else {.
- Перед добавлением кода найди существующую реализацию. Выделяй самостоятельные части UI и повторяющиеся операции. Держи правила предметной области вне JSX и HTTP-обработчиков.

Пример формы объявления компонента

```tsx
import type { SegmentedControlProps } from "./segmented-control.types";

/** Позволяет выбрать один из доступных вариантов. */
export const SegmentedControl = <T extends string>(
  props: SegmentedControlProps<T>,
) => {
  const { options, value, onChange } = props;

  return (
    <div>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.icon}

          {option.label}
        </button>
      ))}
    </div>
  );
};
```

## Интерфейс

Используй компоненты shadcn/ui из src/shared/ui и Lucide из lucide-react. Конфигурация находится в components.json. Исходники Button, Input, NativeSelect, Label, Card, Badge и Skeleton взяты из реестра https://ui.shadcn.com/r/styles/new-york-v4/ и адаптированы к соглашениям проекта. Лицензия находится в src/shared/ui/LICENSE-shadcn.

Для основного действия используй Button с variant="default", для вторичных действий — outline или ghost. Цвет основного действия и активного выбора задаётся через --primary в src/app/style.css. Не переопределяй оформление нативных кнопок и полей глобальными селекторами.
