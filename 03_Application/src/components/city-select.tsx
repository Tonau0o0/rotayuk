import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { TURKISH_CITIES } from "@/lib/constants/cities";

type Props = Omit<React.ComponentProps<typeof NativeSelect>, "children"> & {
  placeholder?: string;
};

/** Native <select> of the 81 provinces — works without JS and on mobile. */
export function CitySelect({ placeholder = "Şehir seçin", className, ...props }: Props) {
  return (
    <NativeSelect className={className ?? "w-full"} {...props}>
      <NativeSelectOption value="">{placeholder}</NativeSelectOption>
      {TURKISH_CITIES.map((c) => (
        <NativeSelectOption key={c} value={c}>
          {c}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
