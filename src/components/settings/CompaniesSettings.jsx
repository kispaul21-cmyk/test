import { CustomSelect } from '../common';

const CompaniesSettings = ({ companySortBy, setCompanySortBy, showLogos, setShowLogos }) => (
    <div className="space-y-6">
        <div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Настройки компаний</h2>
            <p className="text-sm text-gray-500">Управление отображением списка компаний</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
            {/* Sort By */}
            <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">Сортировка по умолчанию</label>
                <CustomSelect
                    value={companySortBy}
                    onChange={setCompanySortBy}
                    options={[
                        { value: 'name', label: 'По названию (А-Я)' },
                        { value: 'created_at', label: 'По дате создания' },
                        { value: 'deals_count', label: 'По количеству сделок' }
                    ]}
                    className="w-full"
                />
            </div>

            {/* Show Logos */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-sm font-semibold text-gray-700">Показывать логотипы</h3>
                    <p className="text-xs text-gray-500 mt-1">Отображать логотипы компаний в списке</p>
                </div>
                <button
                    onClick={() => setShowLogos(!showLogos)}
                    className={`relative w-12 h-6 rounded-full transition ${showLogos ? 'bg-blue-600' : 'bg-gray-300'}`}
                >
                    <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${showLogos ? 'translate-x-6' : ''}`} />
                </button>
            </div>
        </div>
    </div>
);

export default CompaniesSettings;
