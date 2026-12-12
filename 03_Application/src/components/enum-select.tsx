import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

type Props<T extends string> = Omit<React.ComponentProps<typeof NativeSelect>, "children"> & {
  labels: Record<T, string>;
  /** Verilirse boş değerli ilk seçenek olur. */
  placeholder?: string;
};

/** Etiket sözlüğünden üretilen yerel `<select>`. */
export function EnumSelect<T extends string>({ labels, placeholder, ...props }: Props<T>) {
  return (
    <NativeSelect className="w-full" {...props}>
      {placeholder !== undefined && <NativeSelectOption value="">{placeholder}</NativeSelectOption>}
      {Object.entries<string>(labels).map(([value, label]) => (
        <NativeSelectOption key={value} value={value}>
          {label}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
