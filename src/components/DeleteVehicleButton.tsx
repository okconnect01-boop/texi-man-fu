"use client";

export default function DeleteVehicleButton({
  action,
  unitNumber,
}: {
  action: () => Promise<void>;
  unitNumber: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(`Supprimer le véhicule ${unitNumber} ? Cette action est irréversible.`)) {
          e.preventDefault();
        }
      }}
    >
      <button type="submit" className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50">
        Supprimer
      </button>
    </form>
  );
}
