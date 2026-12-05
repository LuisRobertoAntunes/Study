'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useData } from '../context/DataContext';
import { FaTrash } from 'react-icons/fa';

export default function PlanSelector() {
  const { selectedDataFile, setSelectedDataFile, availablePlans, deletePlan } = useData();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isDeselectConfirmModalOpen, setIsDeselectConfirmModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleDeleteClick = (e: React.MouseEvent, planToDelete: string) => {
    e.stopPropagation();
    if (window.confirm(`Tem certeza que deseja excluir o plano "${planToDelete.replace('.json', '')}"? Esta ação não pode ser desfeita.`)) {
      deletePlan(planToDelete);
    }
  };

  const handleDeselectClick = () => {
    setIsDeselectConfirmModalOpen(true);
  };

  const handleConfirmDeselect = () => {
    setSelectedDataFile(''); // Deseleciona o plano
    setIsDeselectConfirmModalOpen(false);
    setIsDropdownOpen(false); // Fecha o dropdown após deselecionar
  };

  return (
    <div className="relative w-full min-w-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        title={selectedDataFile ? selectedDataFile.replace('.json', '') : 'Selecione o Plano'}
        className="flex w-full min-w-0 items-center overflow-hidden rounded-full border border-gold-500 bg-white py-2 pl-4 pr-8 text-base font-medium text-gold-500 shadow-md transition-colors hover:bg-gray-50 dark:border-gold-600 dark:bg-gray-800 dark:text-gold-400 dark:hover:bg-gray-700"
      >
        <span className="block min-w-0 flex-1 truncate text-left">
          {selectedDataFile ? selectedDataFile.replace('.json', '').toUpperCase() : 'Selecione o Plano'}
        </span>
        <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
          <svg className="h-5 w-5 text-gray-400 dark:text-gray-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 3a.75.75 0 01.53.22l3.5 3.5a.75.75 0 01-1.06 1.06L10 4.81 6.53 8.28a.75.75 0 01-1.06-1.06l3.5-3.5A.75.75 0 0110 3zm-3.72 9.53a.75.75 0 011.06 0L10 15.19l2.67-2.66a.75.75 0 111.06 1.06l-3.5 3.5a.75.75 0 01-1.06 0l-3.5-3.5a.75.75 0 010-1.06z" clipRule="evenodd" />
          </svg>
        </span>
      </button>
      {isDropdownOpen && (
        <div className="absolute bottom-full z-20 mb-2 max-h-60 w-full min-w-0 max-w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none dark:bg-gray-800 sm:text-sm">
          {availablePlans.map((plan) => (
            <div
              key={plan}
              onClick={() => {
                setSelectedDataFile(plan);
                setIsDropdownOpen(false);
              }}
              className="text-gray-900 dark:text-gray-100 cursor-pointer select-none relative py-2 pl-3 pr-9 hover:bg-gold-100 dark:hover:bg-gray-700 flex items-center justify-between"
            >
              <span className="block min-w-0 whitespace-normal break-words">
                {plan.replace('.json', '').toUpperCase()}
                {plan === selectedDataFile && <span className="ml-2 text-gold-500 dark:text-gold-400 font-semibold">(Ativo)</span>}
              </span>
            </div>
          ))}
        </div>
      )}
      </div>
  );
}
