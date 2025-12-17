import React, { useState, useEffect } from 'react';
import { X, Package, Save, Plus } from 'lucide-react';

const ProductModal = ({ isOpen, onClose, onSave, product, categories, onCreateCategory }) => {
    const [formData, setFormData] = useState({
        name: '',
        code: '',
        article: '',
        description: '',
        price: '',
        buy_price: '',
        unit: 'шт',
        category_id: '',
        barcode: '',
        weight: '',
        volume: ''
    });
    const [saving, setSaving] = useState(false);
    const [showNewCategory, setShowNewCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    // Единицы измерения
    const units = ['шт', 'кг', 'г', 'л', 'м', 'м²', 'м³', 'час', 'услуга', 'комплект'];

    // Заполнение формы при редактировании
    useEffect(() => {
        if (product) {
            setFormData({
                name: product.name || '',
                code: product.code || '',
                article: product.article || '',
                description: product.description || '',
                price: product.price || '',
                buy_price: product.buy_price || '',
                unit: product.unit || 'шт',
                category_id: product.category_id || '',
                barcode: product.barcodes?.[0] || '',
                weight: product.weight || '',
                volume: product.volume || ''
            });
        } else {
            setFormData({
                name: '',
                code: '',
                article: '',
                description: '',
                price: '',
                buy_price: '',
                unit: 'шт',
                category_id: '',
                barcode: '',
                weight: '',
                volume: ''
            });
        }
    }, [product, isOpen]);

    // Обработка изменений
    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    // Сохранение
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            return;
        }

        setSaving(true);

        // Подготовка данных для сохранения
        const { barcode, ...rest } = formData;
        const dataToSave = {
            ...rest,
            price: parseFloat(formData.price) || 0,
            buy_price: parseFloat(formData.buy_price) || null,
            weight: parseFloat(formData.weight) || null,
            volume: parseFloat(formData.volume) || null,
            barcodes: barcode?.trim() ? [barcode.trim()] : null,
            category_id: formData.category_id || null
        };

        const success = await onSave(dataToSave);

        setSaving(false);

        if (success) {
            onClose();
        }
    };

    // Создание новой категории
    const handleCreateCategory = async () => {
        if (!newCategoryName.trim()) return;

        const result = await onCreateCategory(newCategoryName.trim());
        if (result.success) {
            setFormData(prev => ({ ...prev, category_id: result.data.id }));
            setNewCategoryName('');
            setShowNewCategory(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
                {/* Заголовок */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-indigo-50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                            <Package className="text-white" size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-800">
                                {product ? 'Редактирование товара' : 'Новый товар'}
                            </h2>
                            <p className="text-xs text-gray-500">
                                {product ? 'Измените данные товара' : 'Заполните данные товара'}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white hover:shadow-md rounded-full text-gray-400 hover:text-red-500 transition"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Форма */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Название */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                            Название *
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            placeholder="Например: Ноутбук Lenovo ThinkPad"
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                            required
                            autoFocus
                        />
                    </div>

                    {/* Код и Артикул */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                Код
                            </label>
                            <input
                                type="text"
                                value={formData.code}
                                onChange={(e) => handleChange('code', e.target.value)}
                                placeholder="001"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition font-mono"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                Артикул
                            </label>
                            <input
                                type="text"
                                value={formData.article}
                                onChange={(e) => handleChange('article', e.target.value)}
                                placeholder="A-001"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition font-mono"
                            />
                        </div>
                    </div>

                    {/* Закупочная цена и Цена продажи */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                Закупочная цена, ₽
                            </label>
                            <input
                                type="number"
                                value={formData.buy_price}
                                onChange={(e) => handleChange('buy_price', e.target.value)}
                                placeholder="0"
                                min="0"
                                step="0.01"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                Цена продажи, ₽
                            </label>
                            <input
                                type="number"
                                value={formData.price}
                                onChange={(e) => handleChange('price', e.target.value)}
                                placeholder="0"
                                min="0"
                                step="0.01"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                            />
                        </div>
                    </div>

                    {/* Единица и Категория */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                Единица измерения
                            </label>
                            <select
                                value={formData.unit}
                                onChange={(e) => handleChange('unit', e.target.value)}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer transition"
                            >
                                {units.map(unit => (
                                    <option key={unit} value={unit}>{unit}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                Категория
                            </label>
                            {showNewCategory ? (
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={newCategoryName}
                                        onChange={(e) => setNewCategoryName(e.target.value)}
                                        placeholder="Название..."
                                        className="flex-1 px-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={handleCreateCategory}
                                        className="px-3 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 transition"
                                    >
                                        <Plus size={18} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowNewCategory(false);
                                            setNewCategoryName('');
                                        }}
                                        className="px-3 py-2 bg-gray-200 text-gray-600 rounded-xl hover:bg-gray-300 transition"
                                    >
                                        <X size={18} />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex gap-2">
                                    <select
                                        value={formData.category_id}
                                        onChange={(e) => handleChange('category_id', e.target.value)}
                                        className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer transition"
                                    >
                                        <option value="">Без категории</option>
                                        {categories.map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => setShowNewCategory(true)}
                                        className="px-3 py-2 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition"
                                        title="Создать категорию"
                                    >
                                        <Plus size={18} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Штрихкод */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                            Штрихкод
                        </label>
                        <input
                            type="text"
                            value={formData.barcode}
                            onChange={(e) => handleChange('barcode', e.target.value)}
                            placeholder="4600000000001"
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition font-mono"
                        />
                    </div>

                    {/* Вес и Объём */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                Вес, кг
                            </label>
                            <input
                                type="number"
                                value={formData.weight}
                                onChange={(e) => handleChange('weight', e.target.value)}
                                placeholder="0"
                                min="0"
                                step="0.001"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                Объём, м³
                            </label>
                            <input
                                type="number"
                                value={formData.volume}
                                onChange={(e) => handleChange('volume', e.target.value)}
                                placeholder="0"
                                min="0"
                                step="0.0001"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                            />
                        </div>
                    </div>

                    {/* Описание */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                            Описание
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                            placeholder="Краткое описание товара..."
                            rows={3}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
                        />
                    </div>
                </form>

                {/* Футер */}
                <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="px-6 py-3 text-gray-500 font-semibold hover:bg-gray-200 rounded-xl transition"
                    >
                        Отмена
                    </button>
                    <button
                        onClick={handleSubmit}
                        disabled={saving || !formData.name.trim()}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-lg shadow-blue-200 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                    >
                        <Save size={18} />
                        {saving ? 'Сохранение...' : 'Сохранить'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ProductModal;
