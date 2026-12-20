import { readQrCode } from "@mosaic/ui/lib/read-qr";
import { useRef, useState } from "react";
import type { ReceiptRead } from "../../shared/contract.ts";
import { useReadPhoto, useReadQr } from "../api/use-readers.ts";
import { combined } from "./combined.ts";
import { smallPhoto } from "./small-photo.ts";

export interface Found {
  /** what the code of the receipt says */
  read: ReceiptRead;
  /** the photo the code was found on, which a model can be asked to add to */
  file: File;
}

/** A photo leaves the browser only when its code cannot be read here or the owner asks for more */
export function useReceipt(onRead: (read: ReceiptRead) => void) {
  // a reading that ends after the window was closed or a newer one began is dropped
  const reading = useRef(0);
  const qr = useReadQr();
  const model = useReadPhoto();
  const [looking, setLooking] = useState(false);
  const [notPicture, setNotPicture] = useState(false);
  const [found, setFound] = useState<Found | null>(null);

  const clear = (): void => {
    reading.current += 1;
    qr.reset();
    model.reset();
    setFound(null);
    setNotPicture(false);
  };
  const use = (read: ReceiptRead): void => {
    clear();
    onRead(read);
  };
  // a refusal of a route stays in its mutation and is worded in the window
  const askModel = async (file: File): Promise<ReceiptRead | null> => {
    const photo = await smallPhoto(file).catch(() => null);
    if (!photo) {
      setNotPicture(true);
      return null;
    }
    return model.mutateAsync(photo).catch(() => null);
  };

  return {
    found,
    notPicture,
    error: qr.error ?? model.error,
    busy: looking || qr.isPending || model.isPending,
    clear,
    use,
    async photo(file: File): Promise<void> {
      clear();
      const own = reading.current;
      setLooking(true);
      try {
        const text = await readQrCode(file).catch(() => null);
        const read = text ? await qr.mutateAsync(text).catch(() => null) : null;
        if (own !== reading.current) return;
        if (read) return setFound({ read, file });
        // a code of something else is no reason to give the photo up
        qr.reset();
        const seen = await askModel(file);
        if (seen && own === reading.current) use(seen);
      } finally {
        setLooking(false);
      }
    },
    async refine(): Promise<void> {
      if (!found) return;
      const own = reading.current;
      model.reset();
      const seen = await askModel(found.file);
      if (seen && own === reading.current) use(combined(found.read, seen));
    },
    async code(text: string): Promise<void> {
      clear();
      const own = reading.current;
      const read = await qr.mutateAsync(text).catch(() => null);
      if (read && own === reading.current) use(read);
    },
  };
}
