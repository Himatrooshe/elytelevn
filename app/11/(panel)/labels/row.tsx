"use client";

import { useState } from "react";
import { deleteLabelAction, renameLabelAction } from "../../actions";
import { ActionButton, ActionForm } from "../../ui";

export function LabelRow({ id, name, products }: { id: number; name: string; products: number }) {
  const [editing, setEditing] = useState(false);
  return <tr>
    <td data-label="Label">{editing
      ? <ActionForm className="inline-edit" action={renameLabelAction.bind(null, id)}><input name="name" defaultValue={name} maxLength={30} required aria-label="Label name" autoFocus/><button className="button">Save</button><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button></ActionForm>
      : <span className="strong">{name}</span>}</td>
    <td data-label="Products">{products}</td>
    <td data-label="">{!editing && <span className="row-actions"><button type="button" className="ghost" onClick={() => setEditing(true)}>Edit</button>
      <ActionButton action={deleteLabelAction.bind(null, id)} className="ghost danger-text" confirm={`Delete “${name}”? It is also taken off ${products} ${products === 1 ? "product" : "products"}.`}>Delete</ActionButton></span>}</td>
  </tr>;
}
