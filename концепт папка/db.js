const DB = {
    stages: [
        { id: 'neg', name: 'Переговоры', color: '#3b82f6', count: 0 }, // Синий
        { id: 'dec', name: 'Принимают решение', color: '#eab308', count: 0 }, // Желтый
        { id: 'con', name: 'Договор', color: '#22c55e', count: 0 }, // Зеленый
    ],
    deals: [
        {
            id: 1,
            title: 'Поставка серверов Dell R740',
            company: 'АО "АЛЬФА-БАНК"',
            inn: '7728168971',
            contact: {
                name: 'Алексей Иванов',
                email: 'alex@alfa.ru',
                phone: '348-909-348'
            },
            date: '27.11.2025',
            amount: 1250000,
            stage: 'neg'
        },
        {
            id: 2,
            title: 'Лицензии ПО',
            company: 'ИП Смирнов',
            amount: 45000,
            stage: 'neg',
            date: 'Вчера',
            tasks: 0,
            history: []
        },
        {
            id: 3,
            title: 'Разработка сайта',
            company: 'ЗАО Вектор',
            amount: 200000,
            stage: 'dec', // На другом этапе
            date: '10 окт',
            tasks: 1,
            history: []
        }
    ],
    tasks: [
        {
            id: 'task-logistics',
            dealId: 1,
            title: 'Заказать пропуск на авто',
            deadline: 'Завтра',
            deadlineType: 'orange',
            type: 'logistics',
            color: 'orange',
            icon: 'truck',
            subtasks: [
                { id: 1, text: 'Получить номер авто', done: false },
                { id: 2, text: 'Отправить заявку в СБ', done: false }
            ]
        },
        {
            id: 'task-contract',
            dealId: 1,
            title: 'Согласовать договор',
            deadline: '14:00',
            deadlineType: 'red',
            type: 'contract',
            color: 'purple',
            icon: 'file-contract',
            urgent: true,
            attachments: 2,
            subtasks: [
                { id: 1, text: 'Проверить реквизиты', done: false }
            ]
        },
        {
            id: 'task-delivery',
            dealId: 3,
            title: 'Уточнить сроки поставки',
            deadline: '15 Дек',
            deadlineType: 'orange',
            type: 'delivery',
            color: 'blue',
            icon: 'calendar',
            subtasks: []
        }
    ],
    messages: [
        {
            id: 1,
            dealId: 1,
            taskId: 'task-logistics',
            author: 'other',
            authorName: 'K',
            text: 'Номер авто: А777АА 777',
            time: '10:00',
            date: 'Сегодня'
        },
        {
            id: 2,
            dealId: 1,
            taskId: 'task-contract',
            author: 'me',
            text: 'Правки отправил.',
            time: '10:30',
            date: 'Сегодня'
        }
    ]
};