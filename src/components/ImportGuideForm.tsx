'use client';

import React, { useRef, useState } from 'react';
import { useNotification } from '../context/NotificationContext';
import { useData } from '../context/DataContext';
import { FaClipboard, FaFileUpload, FaPlusCircle } from 'react-icons/fa';

const ImportGuideForm = ({ onCreatePlan }: { onCreatePlan: () => void }) => {
  const { refreshPlans } = useData();
  const { showNotification } = useNotification();
  const [guideUrl, setGuideUrl] = useState('');
  const [jsonText, setJsonText] = useState('');
  const [isJsonVisible, setIsJsonVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guideUrl.trim()) {
      showNotification('Por favor, insira uma URL válida.', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/import-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guideUrl: guideUrl.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Ocorreu um erro desconhecido.');

      showNotification(result.message || 'Guia importado com sucesso!', 'success');
      setGuideUrl('');
      await refreshPlans();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Falha na comunicação com o servidor.';
      showNotification(`Erro ao importar: ${errorMessage}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const importPlanJson = async (content: string) => {
    if (!content.trim()) {
      showNotification('Cole o JSON do plano primeiro.', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/import-plan-json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonText: content }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Não foi possível importar o plano.');

      await refreshPlans();
      showNotification(`Plano "${result.name}" importado com sucesso.`, 'success');
      setJsonText('');
      setIsJsonVisible(false);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Falha ao importar o arquivo JSON.';
      showNotification(`Erro ao importar: ${errorMessage}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChosen = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) {
      showNotification('Selecione um arquivo .json válido.', 'error');
      return;
    }

    try {
      await importPlanJson(await file.text());
    } catch {
      showNotification('Não foi possível ler o arquivo selecionado.', 'error');
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-8">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4">Importar Guia de Estudo do Tec</h2>
      <form onSubmit={handleSubmit}>
        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="url"
            value={guideUrl}
            onChange={(e) => setGuideUrl(e.target.value)}
            placeholder="Cole a URL do guia do Tec Concursos aqui"
            className="flex-grow px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gold-500 text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:dark:border-gray-600 dark:focus:ring-gold-400"
            disabled={isLoading}
          />

          <button
            type="submit"
            className="px-6 py-2 bg-gold-500 text-white font-semibold rounded-lg hover:bg-gold-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Importando...
              </>
            ) : (
              'Importar Guia'
            )}
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onCreatePlan}
          className="flex items-center px-4 py-2 bg-gold-500 text-white rounded-full shadow-lg hover:bg-gold-600 transition-all duration-300 text-base font-semibold"
        >
          <FaPlusCircle className="mr-2 text-lg" aria-hidden="true" />
          Criar Novo Plano
        </button>
        <button
          type="button"
          onClick={() => setIsJsonVisible((visible) => !visible)}
          className="flex items-center px-4 py-2 bg-gold-500 text-white rounded-full shadow-lg hover:bg-gold-600 transition-all duration-300 text-base font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
          disabled={isLoading}
          aria-expanded={isJsonVisible}
        >
          <FaClipboard className="mr-2 text-lg" aria-hidden="true" />
          Colar JSON
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center px-4 py-2 bg-gold-500 text-white rounded-full shadow-lg hover:bg-gold-600 transition-all duration-300 text-base font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
          disabled={isLoading}
        >
          <FaFileUpload className="mr-2 text-lg" aria-hidden="true" />
          Arquivo JSON
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChosen}
          className="hidden"
          aria-label="Selecionar arquivo JSON do plano"
        />
      </div>

      {isJsonVisible && (
        <div className="mt-4">
          <label htmlFor="plan-json-content" className="mb-2 block font-semibold text-gray-800 dark:text-gray-100">Conteúdo JSON do plano</label>
          <textarea
            id="plan-json-content"
            value={jsonText}
            onChange={(event) => setJsonText(event.target.value)}
            placeholder="Cole aqui o conteúdo do arquivo JSON do plano"
            rows={8}
            disabled={isLoading}
            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gold-500 text-gray-900 dark:bg-gray-700 dark:text-gray-100 dark:border-gray-600 dark:focus:ring-gold-400 font-mono text-sm"
          />
          <button
            type="button"
            onClick={() => void importPlanJson(jsonText)}
            disabled={isLoading || !jsonText.trim()}
            className="mt-3 px-6 py-2 bg-gold-500 text-white font-semibold rounded-lg hover:bg-gold-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Importando...' : 'Importar JSON'}
          </button>
        </div>
      )}
    </div>
  );
};

export default ImportGuideForm;
