"use client";
import LegacyOverlay from "./LegacyOverlay";
import CrudTable, { type Col } from "./CrudTable";

/** Overlay legado com CRUD de um modelo via /api/crud. */
export default function CrudOverlay({ title, model, columns, createLabel, fields, onClose, note }: {
  title: string;
  model: string;
  columns: Col[];
  createLabel: string;
  fields: { key: string; label: string; type?: string }[];
  onClose: () => void;
  note?: string;
}) {
  return (
    <LegacyOverlay title={title} onClose={onClose}>
      {note && <p className="text-sm text-slate-500 mb-3">{note}</p>}
      <CrudTable model={model} columns={columns} createLabel={createLabel} fields={fields} title={title} />
    </LegacyOverlay>
  );
}
