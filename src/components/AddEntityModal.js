import React, { useState } from 'react';

export function AddEntityModal({ title, onClose, onSave }) {
  const [name, setName] = useState('');
  const [gender, setGender] = useState('female');

  return (
    <div className="modal-backdrop modal-layer-top" role="presentation" onMouseDown={onClose}>
      <div className="modal-panel modal-small" onMouseDown={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <label className="form-row">
          <span>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        {title.includes('Therapist') && (
          <label className="form-row">
            <span>Gender</span>
            <select value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>
        )}
        <div className="modal-actions">
          <button type="button" className="btn-outline-danger" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn-brown"
            onClick={() => {
              if (!name.trim()) return;
              onSave({ name: name.trim(), gender });
            }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
