/**
 * Хук для работы с документами
 */

import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import DocumentService, { DOCUMENT_TYPES, DOCUMENT_STATUSES } from '../services/api/DocumentService';

export { DOCUMENT_TYPES, DOCUMENT_STATUSES };

export const useDocuments = (initialFilters = {}) => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [stats, setStats] = useState(null);

  // Загрузка документов
  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await DocumentService.getDocuments(filters);
      setDocuments(data);
    } catch (err) {
      setError(err.message);
      toast.error('Ошибка загрузки документов');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Загрузка статистики
  const fetchStats = useCallback(async () => {
    try {
      const data = await DocumentService.getDocumentsStats();
      setStats(data);
    } catch (err) {
      console.error('Ошибка загрузки статистики:', err);
    }
  }, []);

  // Загрузка при монтировании и изменении фильтров
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Создать документ
  const createDocument = useCallback(async (docData) => {
    try {
      const doc = await DocumentService.createDocument(docData);
      toast.success(`Документ ${doc.number} создан`);
      fetchDocuments();
      return doc;
    } catch (err) {
      toast.error('Ошибка создания документа');
      throw err;
    }
  }, [fetchDocuments]);

  // Создать счёт из заказа
  const createInvoiceFromOrder = useCallback(async (order) => {
    try {
      const invoice = await DocumentService.createInvoiceFromOrder(order);
      toast.success(`Счёт ${invoice.number} создан`);
      fetchDocuments();
      return invoice;
    } catch (err) {
      toast.error('Ошибка создания счёта');
      throw err;
    }
  }, [fetchDocuments]);

  // Обновить статус
  const updateStatus = useCallback(async (id, status) => {
    try {
      await DocumentService.updateDocumentStatus(id, status);
      toast.success('Статус обновлён');
      fetchDocuments();
    } catch (err) {
      toast.error('Ошибка обновления статуса');
      throw err;
    }
  }, [fetchDocuments]);

  // Удалить документ
  const deleteDocument = useCallback(async (id) => {
    try {
      await DocumentService.deleteDocument(id);
      toast.success('Документ удалён');
      fetchDocuments();
    } catch (err) {
      toast.error('Ошибка удаления документа');
      throw err;
    }
  }, [fetchDocuments]);

  // Обновить фильтры
  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Сбросить фильтры
  const resetFilters = useCallback(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  return {
    documents,
    loading,
    error,
    filters,
    stats,
    fetchDocuments,
    fetchStats,
    createDocument,
    createInvoiceFromOrder,
    updateStatus,
    deleteDocument,
    updateFilters,
    resetFilters,
    DOCUMENT_TYPES,
    DOCUMENT_STATUSES
  };
};

export default useDocuments;
