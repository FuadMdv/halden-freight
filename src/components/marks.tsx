/** A solid truck for small sizes, where a thin outline would be lost. */
export function TruckMark() {
  return (
    <svg className="truck-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 5h11.5A1.5 1.5 0 0 1 16 6.500V8h2.700a2 2 0 0 1 1.660.890l2.300 3.440a2 2 0 0 1 .340 1.110V16a1.500 1.500 0 0 1-1.500 1.500h-.600a2.900 2.900 0 0 1-5.700 0H9.300a2.900 2.900 0 0 1-5.700 0H3A1.500 1.500 0 0 1 1.500 16V6.500A1.500 1.500 0 0 1 3 5Zm13 5v3h5l-1.900-2.700a.700.700 0 0 0-.570-.300ZM6.450 18.200a1.200 1.200 0 1 0 0-2.400 1.200 1.200 0 0 0 0 2.400Zm11.600 0a1.200 1.200 0 1 0 0-2.400 1.200 1.200 0 0 0 0 2.400Z" />
    </svg>
  );
}

export const initialsOf = (name: string) => name.split(" ").map((word) => word[0]).join("");
