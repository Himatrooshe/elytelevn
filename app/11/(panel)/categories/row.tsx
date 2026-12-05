"use client";

import { useState } from "react";
import { deleteCategoryAction, renameCategoryAction } from "../../actions";
import { ActionButton, ActionForm } from "../../ui";

export function CategoryRow({ id, name, products }: { id: number; name: string; products: number }) {
  const [editing, setEditing] = useState(false);
  return <tr>
    <td data-label="Category">{editing
      ? <ActionForm className="inline-edit" action={renameCategoryAction.bind(null, id)}><input name="name" defaultValue={name} maxLength={60} required aria-label="Category name" autoFocus/><button className="button">Save</button><button type="button" className="ghost" onClick={() => setEditing(false)}>Cancel</button></ActionForm>
      : <span className="strong">{name}</span>}</td>
    <td data-label="Products">{products}</td>
    <td data-label="">{!editing && <span className="row-actions"><button type="button" className="ghost" onClick={() => setEditing(true)}>Edit</button>
      <ActionButton action={deleteCategoryAction.bind(null, id)} className="ghost danger-text" confirm={`Delete “${name}”?`}>Delete</ActionButton></span>}</td>
  </tr>;
}
