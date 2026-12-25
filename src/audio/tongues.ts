// What the control rooms say in their own language. Every line stands for one of the same name in lines.ts, whose English goes under it as a small caption.
// The part before the first @ holds what any launch may need; after `@russia` and so on come the words of that agency's own room. [50=пятьдесят] is written the first way and spoken the second.
export type Lang = 'ru' | 'zh' | 'fr' | 'ja' | 'hi' | 'ko' | 'it' | 'pt' | 'fa' | 'he';
interface Tongue { /** in English */ name: string; own: string; rtl?: boolean; /** who is speaking, by the letters of WHO */ who: Record<string, string>; text: string }

const ru: Tongue = { name: 'Russian', own: 'русский', who: { L: 'Центр управления', P: 'Двигатели', F: 'Баллистики', R: 'Посадка', T: 'Телеметрия', C: 'Земля', W: 'Экипаж' }, text: `
n0 Ноль.
n1 Один.
n2 Два.
n3 Три.
n4 Четыре.
n5 Пять.
n6 Шесть.
n7 Семь.
n8 Восемь.
n9 Девять.
n10 Десять.
n11 Одиннадцать.
n12 Двенадцать.
t60 Минутная готовность.
t30 Тридцать секунд до старта.
t20 Двадцать секунд до старта.
go Все службы к пуску готовы.
ign Зажигание!
lift Подъём!
tower Ракета прошла башню обслуживания.
pitch Ракета начала разворот по тангажу.
pwr Питание и телеметрия в норме.
p1 Двигатели первой ступени работают нормально.
pc Давление в камерах сгорания в норме.
traj Траектория расчётная.
track Ракета идёт по расчётной траектории.
mach Ракета перешла на сверхзвук.
maxq Максимальный скоростной напор.
thrdn Двигатели снижают тягу.
thrup Двигатели вышли на полную тягу.
solids Твердотопливные ускорители работают устойчиво.
strap Есть отделение боковых ускорителей.
strap0 Отделение боковых ускорителей.
beco Выключение двигателей ускорителей.
core Центральный блок работает устойчиво.
coreign Зажигание двигателя центрального блока.
meco Выключение главных двигателей.
c1 Выключение двигателей первой ступени.
b1 Первая ступень отработала.
cc Выключение двигателя центрального блока.
sep Есть отделение ступени.
sep0 Отделение ступени.
s1 Есть отделение первой ступени.
s2 Есть отделение второй ступени.
s3 Есть отделение третьей ступени.
i2 Зажигание двигателя второй ступени.
i3 Зажигание двигателя третьей ступени.
i4 Зажигание двигателя четвёртой ступени.
run2 Двигатель второй ступени вышел на режим.
c2 Выключение двигателя второй ступени.
b2 Вторая ступень отработала.
c3 Выключение двигателя третьей ступени.
b3 Третья ступень отработала.
c4 Выключение двигателя четвёртой ступени.
fair Есть сброс головного обтекателя.
fair0 Сброс головного обтекателя.
les Есть отделение башни спасения.
space Сто километров. Ракета в космосе.
p2 Двигатель верхней ступени работает нормально.
term Конечный участок наведения.
cut Есть выключение двигателя.
orbit Есть выход на расчётную орбиту.
burn Есть повторное включение двигателя.
burnx Выключение двигателя. Импульс отработан нормально.
tli Идёт разгон к Луне.
tlix Разгон завершён. Летим к Луне.
dep Есть отделение космического аппарата.
wings Солнечные батареи раскрыты.
aos Есть приём сигнала.
tlm Телеметрия поступает устойчиво.
ok Всё идёт штатно.
bye Выведение завершено. Поздравляем всех!
a5 Высота [5=пять] километров.
a10 Высота [10=десять] километров.
a20 Высота [20=двадцать] километров.
a30 Высота [30=тридцать] километров.
a40 Высота [40=сорок] километров.
a50 Высота [50=пятьдесят] километров.
a60 Высота [60=шестьдесят] километров.
a80 Высота [80=восемьдесят] километров.
a120 Высота [120=сто двадцать] километров.
a150 Высота [150=сто пятьдесят] километров.
a200 Высота [200=двести] километров.
v2 Скорость [2 000=две тысячи] километров в час.
v5 Скорость [5 000=пять тысяч] километров в час.
v10 Скорость [10 000=десять тысяч] километров в час.
v15 Скорость [15 000=пятнадцать тысяч] километров в час.
v20 Скорость [20 000=двадцать тысяч] километров в час.
v25 Скорость [25 000=двадцать пять тысяч] километров в час.
d100 Дальность [100=сто] километров.
d500 Дальность [500=пятьсот] километров.
d1000 Дальность [1 000=тысяча] километров.
d2000 Дальность [2 000=две тысячи] километров.
los Потеря сигнала.
gone Мы потеряли ракету.
fts Аварийный подрыв. Ракета уничтожена.
ftsb Аварийный подрыв ускорителя.
save Всем постам: сохранить данные.
@russia
pusk Пуск!
pre Предварительная!
int Промежуточная!
main Главная!
s10 Десять секунд. Полёт нормальный.
s20 Двадцать секунд. Тангаж, рысканье, вращение в норме.
s40 Сорок секунд. Давление в камерах двигателей в норме.
s80 Восемьдесят секунд. Полёт устойчивый.
s100 Сто секунд. Полёт нормальный.
s200 Двести секунд. Параметры конструкции и двигателей в норме.
s400 Четыреста секунд. Параметры двигателя в норме.
s500 Пятьсот секунд. Полёт устойчивый.
crew Самочувствие хорошее. На борту порядок.
strap Есть отделение боковых блоков.
les Есть отделение башни спасения.
fair Есть сброс головного обтекателя.
third Есть разделение ступеней. Двигатель третьей ступени работает.
cut Есть выключение двигателя.
rel Есть контакт отделения. Корабль на орбите.
wing Антенны и солнечные батареи раскрыты.` };

const zh: Tongue = { name: 'Mandarin', own: '中文', who: { L: '指挥大厅', P: '动力系统', F: '飞行控制', R: '回收', T: '测控站', C: '北京', W: '航天员' }, text: `
n0 零。
n1 一。
n2 二。
n3 三。
n4 四。
n5 五。
n6 六。
n7 七。
n8 八。
n9 九。
n10 十。
n11 十一。
n12 十二。
t60 一分钟准备。
t30 三十秒准备。
t20 二十秒准备。
go 各系统准备完毕,可以发射。
ign 点火!
lift 起飞!
tower 火箭已飞离发射塔。
pitch 火箭开始转弯。
pwr 供电正常,遥测正常。
p1 一级发动机工作正常。
pc 燃烧室压力正常。
traj 飞行轨迹正常。
track 火箭按预定轨道飞行。
mach 火箭突破音速。
maxq 最大动压。
thrdn 发动机降低推力。
thrup 发动机恢复全推力。
solids 固体助推器工作正常。
strap 助推器分离正常。
strap0 助推器分离。
beco 助推器关机。
core 芯级工作正常。
coreign 芯级发动机点火。
meco 主发动机关机。
c1 一级关机。
b1 一级工作结束。
cc 芯级关机。
sep 级间分离正常。
sep0 级间分离。
s1 一二级分离正常。
s2 二三级分离正常。
s3 三四级分离正常。
i2 二级点火。
i3 三级点火。
i4 四级点火。
run2 二级发动机工作正常。
c2 二级关机。
b2 二级工作结束。
c3 三级关机。
b3 三级工作结束。
c4 四级关机。
fair 整流罩分离正常。
fair0 整流罩分离。
les 逃逸塔分离。
space 高度一百公里,火箭进入太空。
p2 上面级发动机工作正常。
term 进入末段制导。
cut 发动机关机。
orbit 进入预定轨道。
burn 发动机再次点火。
burnx 发动机关机,工作正常。
tli 开始奔月加速。
tlix 奔月加速完成,飞往月球。
dep 器箭分离正常。
wings 太阳帆板展开正常。
aos 发现目标。
tlm 遥测信号正常。
ok 一切正常。
bye 发射圆满完成,祝贺大家!
a5 高度[5=五]公里。
a10 高度[10=十]公里。
a20 高度[20=二十]公里。
a30 高度[30=三十]公里。
a40 高度[40=四十]公里。
a50 高度[50=五十]公里。
a60 高度[60=六十]公里。
a80 高度[80=八十]公里。
a120 高度[120=一百二十]公里。
a150 高度[150=一百五十]公里。
a200 高度[200=二百]公里。
v2 速度每小时[2,000=两千]公里。
v5 速度每小时[5,000=五千]公里。
v10 速度每小时[10,000=一万]公里。
v15 速度每小时[15,000=一万五千]公里。
v20 速度每小时[20,000=两万]公里。
v25 速度每小时[25,000=两万五千]公里。
d100 航程[100=一百]公里。
d500 航程[500=五百]公里。
d1000 航程[1,000=一千]公里。
d2000 航程[2,000=两千]公里。
los 信号消失。
gone 火箭失去联系。
fts 安全自毁,火箭已被炸毁。
ftsb 助推器安全自毁。
save 各号注意,保存数据。
@china
turn 程序转弯。
tn 跟踪正常,遥测信号正常。
wc 文昌跟踪正常,遥测信号正常。
jq 酒泉跟踪正常,遥测信号正常。
xc 西昌跟踪正常,遥测信号正常。
ty 太原跟踪正常,遥测信号正常。
fly 飞行正常。
strap 助推器分离。
s12 一二级分离。
s23 二三级分离。
fair 整流罩分离。
dep 船箭分离。
sat 星箭分离。
wing 太阳帆板展开,工作正常。
win 发射取得圆满成功。` };

const fr: Tongue = { name: 'French', own: 'français', who: { L: 'Centre de lancement', P: 'Propulsion', F: 'Trajectoire', R: 'Récupération', T: 'Télémesure', C: 'Capcom', W: 'Équipage' }, text: `
n0 Zéro.
n1 Un.
n2 Deux.
n3 Trois.
n4 Quatre.
n5 Cinq.
n6 Six.
n7 Sept.
n8 Huit.
n9 Neuf.
n10 Dix.
n11 Onze.
n12 Douze.
t60 H moins une minute.
t30 H moins trente secondes.
t20 H moins vingt secondes.
go Tous les voyants sont au vert.
ign Allumage.
lift Décollage !
tower Le lanceur a dégagé la tour.
pitch Le lanceur commence son basculement.
pwr Alimentation et télémesure nominales.
p1 Propulsion du premier étage nominale.
pc Pression foyer nominale.
traj Trajectoire nominale.
track Le lanceur suit la trajectoire prévue.
mach Le lanceur est supersonique.
maxq Pression dynamique maximale.
thrdn Réduction de la poussée.
thrup Retour à pleine poussée.
solids Propulseurs à poudre nominaux.
strap Séparation des propulseurs confirmée.
strap0 Séparation des propulseurs.
beco Extinction des propulseurs.
core Étage principal nominal.
coreign Allumage de l'étage principal.
meco Extinction des moteurs principaux.
c1 Extinction du premier étage.
b1 Fin de combustion du premier étage.
cc Extinction de l'étage principal.
sep Séparation des étages confirmée.
sep0 Séparation des étages.
s1 Séparation du premier étage confirmée.
s2 Séparation du deuxième étage confirmée.
s3 Séparation du troisième étage confirmée.
i2 Allumage du deuxième étage.
i3 Allumage du troisième étage.
i4 Allumage du quatrième étage.
run2 Le moteur du deuxième étage fonctionne.
c2 Extinction du deuxième étage.
b2 Fin de combustion du deuxième étage.
c3 Extinction du troisième étage.
b3 Fin de combustion du troisième étage.
c4 Extinction du quatrième étage.
fair Séparation de la coiffe confirmée.
fair0 Séparation de la coiffe.
les Largage de la tour de sauvetage.
space Cent kilomètres. Le lanceur est dans l'espace.
p2 Propulsion de l'étage supérieur nominale.
term Guidage terminal.
cut Extinction du moteur.
orbit Injection en orbite nominale.
burn Rallumage du moteur confirmé.
burnx Extinction du moteur. Poussée nominale.
tli Injection vers la Lune en cours.
tlix Injection terminée. En route vers la Lune.
dep Séparation du satellite confirmée.
wings Panneaux solaires déployés.
aos Acquisition du signal.
tlm Télémesure nominale.
ok Tout est nominal.
bye Lancement réussi. Félicitations à toutes les équipes.
a5 Altitude [5=cinq] kilomètres.
a10 Altitude [10=dix] kilomètres.
a20 Altitude [20=vingt] kilomètres.
a30 Altitude [30=trente] kilomètres.
a40 Altitude [40=quarante] kilomètres.
a50 Altitude [50=cinquante] kilomètres.
a60 Altitude [60=soixante] kilomètres.
a80 Altitude [80=quatre-vingts] kilomètres.
a120 Altitude [120=cent vingt] kilomètres.
a150 Altitude [150=cent cinquante] kilomètres.
a200 Altitude [200=deux cents] kilomètres.
v2 Vitesse [2 000=deux mille] kilomètres par heure.
v5 Vitesse [5 000=cinq mille] kilomètres par heure.
v10 Vitesse [10 000=dix mille] kilomètres par heure.
v15 Vitesse [15 000=quinze mille] kilomètres par heure.
v20 Vitesse [20 000=vingt mille] kilomètres par heure.
v25 Vitesse [25 000=vingt-cinq mille] kilomètres par heure.
d100 Distance [100=cent] kilomètres.
d500 Distance [500=cinq cents] kilomètres.
d1000 Distance [1 000=mille] kilomètres.
d2000 Distance [2 000=deux mille] kilomètres.
los Perte du signal.
gone Nous avons perdu le lanceur.
fts Destruction commandée. Le lanceur est détruit.
ftsb Destruction commandée du propulseur.
save À toutes les stations, sauvegardez vos données.
@europe
att À tous de DDO, attention pour le décompte final.
vul Allumage Vulcain !
lift Allumage des boosters. Décollage !
par Tous les paramètres sont nominaux.
prop Propulsion nominale, trajectoire nominale.
eap Séparation des boosters.
fair Séparation de la coiffe.
epc Extinction de l'étage principal.
sep Séparation de l'étage principal.
up Allumage de l'étage supérieur.
natal Station de Natal. Signal acquis.
cut Extinction de l'étage supérieur.
dep Séparation du satellite confirmée.` };

const ja: Tongue = { name: 'Japanese', own: '日本語', who: { L: '発射指揮所', P: '推進系', F: '飛行解析', R: '回収', T: '追跡局', C: '管制', W: '乗組員' }, text: `
n0 ゼロ。
n1 いち。
n2 に。
n3 さん。
n4 よん。
n5 ご。
n6 ろく。
n7 なな。
n8 はち。
n9 きゅう。
n10 じゅう。
n11 じゅういち。
n12 じゅうに。
t60 打ち上げ一分前。
t30 打ち上げ三十秒前。
t20 打ち上げ二十秒前。
go 全システムの準備が完了しました。
ign エンジン点火。
lift リフトオフ!
tower ロケットは発射台を離れました。
pitch ロケットは向きを変えています。
pwr 電源とテレメトリは正常です。
p1 第一段エンジンは正常に燃焼中。
pc 燃焼圧力は正常です。
traj 飛行経路は正常です。
track ロケットは予定の経路を飛行中。
mach ロケットは音速を超えました。
maxq 最大動圧点を通過。
thrdn エンジン推力を下げています。
thrup エンジン推力、全開。
solids 固体ブースターは正常に燃焼中。
strap ブースター分離を確認。
strap0 ブースター分離。
beco ブースター燃焼停止。
core コアステージは正常に燃焼中。
coreign コアステージ点火。
meco メインエンジン燃焼停止。
c1 第一段エンジン燃焼停止。
b1 第一段、燃焼終了。
cc コアステージ、燃焼を停止。
sep 分離を確認。
sep0 分離。
s1 第一段分離を確認。
s2 第二段分離を確認。
s3 第三段分離を確認。
i2 第二段エンジン点火。
i3 第三段エンジン点火。
i4 第四段エンジンに点火。
run2 第二段エンジンは正常に燃焼中。
c2 第二段エンジン燃焼停止。
b2 第二段、燃焼終了。
c3 第三段エンジン燃焼停止。
b3 第三段、燃焼終了。
c4 第四段エンジン燃焼停止。
fair フェアリング分離を確認。
fair0 フェアリング分離。
les 緊急脱出タワー、分離。
space 高度百キロ。ロケットは宇宙に到達しました。
p2 上段エンジンは正常に燃焼中。
term 最終誘導に入りました。
cut エンジン燃焼停止。
orbit 予定の軌道に入りました。
burn エンジン再着火を確認。
burnx エンジン停止。燃焼は正常です。
tli 月へ向かう加速を開始。
tlix 加速終了。月へ向かいます。
dep 衛星分離を確認。
wings 太陽電池パネル、展開完了。
aos 信号を受信。
tlm テレメトリは良好です。
ok すべて順調です。
bye 打ち上げ成功です。皆さん、おめでとうございます。
a5 高度[5=五]キロメートル。
a10 高度[10=十]キロメートル。
a20 高度[20=二十]キロメートル。
a30 高度[30=三十]キロメートル。
a40 高度[40=四十]キロメートル。
a50 高度[50=五十]キロメートル。
a60 高度[60=六十]キロメートル。
a80 高度[80=八十]キロメートル。
a120 高度[120=百二十]キロメートル。
a150 高度[150=百五十]キロメートル。
a200 高度[200=二百]キロメートル。
v2 速度は時速[2,000=二千]キロメートル。
v5 速度は時速[5,000=五千]キロメートル。
v10 速度は時速[10,000=一万]キロメートル。
v15 速度は時速[15,000=一万五千]キロメートル。
v20 速度は時速[20,000=二万]キロメートル。
v25 速度は時速[25,000=二万五千]キロメートル。
d100 飛行距離は[100=百]キロメートル。
d500 飛行距離は[500=五百]キロメートル。
d1000 飛行距離は[1,000=千]キロメートル。
d2000 飛行距離は[2,000=二千]キロメートル。
los 信号が途絶えました。
gone ロケットを失いました。
fts 指令破壊。ロケットは破壊されました。
ftsb ブースターを指令破壊。
save 全局、データを保存してください。
@japan
ign メインエンジン点火。
lift 固体ブースター点火。リフトオフ!
srb 固体ブースター分離。
fair フェアリング分離。
meco 第一段エンジン燃焼停止。
s12 第一段と第二段を分離。
ses 第二段エンジン点火。
seco 第二段エンジン燃焼停止。
dep 衛星分離。` };

const hi: Tongue = { name: 'Hindi', own: 'हिन्दी', who: { L: 'प्रक्षेपण नियंत्रण', P: 'प्रणोदन', F: 'उड़ान गतिकी', R: 'पुनर्प्राप्ति', T: 'ट्रैकिंग', C: 'नियंत्रण कक्ष', W: 'चालक दल' }, text: `
n0 शून्य।
n1 एक।
n2 दो।
n3 तीन।
n4 चार।
n5 पाँच।
n6 छह।
n7 सात।
n8 आठ।
n9 नौ।
n10 दस।
n11 ग्यारह।
n12 बारह।
t60 प्रक्षेपण में एक मिनट शेष।
t30 प्रक्षेपण में तीस सेकंड शेष।
t20 प्रक्षेपण में बीस सेकंड शेष।
go सभी केंद्र प्रक्षेपण के लिए तैयार हैं।
ign इंजन प्रज्वलन।
lift लिफ्ट ऑफ!
tower रॉकेट ने टावर पार कर लिया है।
pitch रॉकेट दिशा बदल रहा है।
pwr पावर और टेलीमेट्री सामान्य हैं।
p1 पहले चरण का इंजन सामान्य है।
pc इंजन का दबाव सामान्य है।
traj उड़ान पथ सामान्य है।
track रॉकेट तय मार्ग पर है।
mach रॉकेट ध्वनि की गति पार कर चुका है।
maxq अधिकतम वायु दबाव।
thrdn इंजन की शक्ति घटाई जा रही है।
thrup इंजन फिर पूरी शक्ति पर है।
solids ठोस बूस्टर सामान्य हैं।
strap बूस्टर अलग होने की पुष्टि।
strap0 बूस्टर अलग हुए।
beco बूस्टर इंजन बंद।
core मुख्य चरण सामान्य है।
coreign मुख्य चरण का प्रज्वलन।
meco मुख्य इंजन बंद।
c1 पहले चरण का इंजन बंद।
b1 पहले चरण का ईंधन समाप्त।
cc मुख्य चरण का इंजन बंद।
sep चरण अलग होने की पुष्टि।
sep0 चरण अलग हुआ।
s1 पहला चरण अलग हुआ।
s2 दूसरा चरण अलग हुआ।
s3 तीसरा चरण अलग हुआ।
i2 दूसरे चरण का प्रज्वलन।
i3 तीसरे चरण का प्रज्वलन।
i4 चौथे चरण का प्रज्वलन।
run2 दूसरे चरण का इंजन चल रहा है।
c2 दूसरे चरण का इंजन बंद।
b2 दूसरे चरण का ईंधन समाप्त।
c3 तीसरे चरण का इंजन बंद।
b3 तीसरे चरण का ईंधन समाप्त।
c4 चौथे चरण का इंजन बंद।
fair ताप कवच अलग होने की पुष्टि।
fair0 ताप कवच अलग हुआ।
les बचाव टावर अलग हुआ।
space सौ किलोमीटर। रॉकेट अंतरिक्ष में है।
p2 ऊपरी चरण का इंजन सामान्य है।
term अंतिम मार्गदर्शन शुरू।
cut इंजन बंद।
orbit निर्धारित कक्षा में प्रवेश।
burn इंजन फिर से चालू।
burnx इंजन बंद। दहन सामान्य रहा।
tli चंद्रमा की ओर प्रस्थान शुरू।
tlix प्रस्थान पूरा। अब चंद्रमा की ओर।
dep अंतरिक्ष यान अलग होने की पुष्टि।
wings सौर पैनल खुल गए हैं।
aos संकेत प्राप्त।
tlm टेलीमेट्री सामान्य है।
ok सब कुछ सामान्य है।
bye प्रक्षेपण सफल रहा। सभी को बधाई।
a5 ऊँचाई [5=पाँच] किलोमीटर।
a10 ऊँचाई [10=दस] किलोमीटर।
a20 ऊँचाई [20=बीस] किलोमीटर।
a30 ऊँचाई [30=तीस] किलोमीटर।
a40 ऊँचाई [40=चालीस] किलोमीटर।
a50 ऊँचाई [50=पचास] किलोमीटर।
a60 ऊँचाई [60=साठ] किलोमीटर।
a80 ऊँचाई [80=अस्सी] किलोमीटर।
a120 ऊँचाई [120=एक सौ बीस] किलोमीटर।
a150 ऊँचाई [150=एक सौ पचास] किलोमीटर।
a200 ऊँचाई [200=दो सौ] किलोमीटर।
v2 गति [2,000=दो हज़ार] किलोमीटर प्रति घंटा।
v5 गति [5,000=पाँच हज़ार] किलोमीटर प्रति घंटा।
v10 गति [10,000=दस हज़ार] किलोमीटर प्रति घंटा।
v15 गति [15,000=पंद्रह हज़ार] किलोमीटर प्रति घंटा।
v20 गति [20,000=बीस हज़ार] किलोमीटर प्रति घंटा।
v25 गति [25,000=पच्चीस हज़ार] किलोमीटर प्रति घंटा।
d100 दूरी [100=एक सौ] किलोमीटर।
d500 दूरी [500=पाँच सौ] किलोमीटर।
d1000 दूरी [1,000=एक हज़ार] किलोमीटर।
d2000 दूरी [2,000=दो हज़ार] किलोमीटर।
los संकेत टूट गया।
gone रॉकेट से संपर्क टूट गया।
fts उड़ान रोकी गई। रॉकेट नष्ट हो गया।
ftsb बूस्टर को नष्ट किया गया।
save सभी केंद्र, अपना डेटा सुरक्षित रखें।
@india
als सभी प्रणालियाँ तैयार। स्वचालित प्रक्षेपण क्रम चालू है।
lift लिफ्ट ऑफ सामान्य।
s200 [S200=एस दो सौ] का प्रदर्शन सामान्य।
l110 [L110=एल एक सौ दस] का प्रज्वलन।
l110n [L110=एल एक सौ दस] का प्रदर्शन सामान्य।
ssep [S200=एस दो सौ] बूस्टर अलग हुए।
hs ताप कवच अलग हुआ।
l110x [L110=एल एक सौ दस] बंद।
lsep [L110=एल एक सौ दस] अलग हुआ।
c25 [C25=सी पच्चीस] का प्रज्वलन।
c25n [C25=सी पच्चीस] का प्रदर्शन सामान्य।
c25x [C25=सी पच्चीस] बंद।
ch3 चंद्रयान तीन अलग हुआ।
dep अंतरिक्ष यान सफलतापूर्वक अलग हुआ।
ps1 [PS1=पी एस एक] का प्रदर्शन सामान्य।
ps1x [PS1=पी एस एक] अलग हुआ।
ps2 [PS2=पी एस दो] का प्रज्वलन।
ps2n [PS2=पी एस दो] का प्रदर्शन सामान्य।
ps2x [PS2=पी एस दो] अलग हुआ।
ps3 [PS3=पी एस तीन] का प्रज्वलन।
ps3x [PS3=पी एस तीन] अलग हुआ।
ps4 [PS4=पी एस चार] का प्रज्वलन।
ps4x [PS4=पी एस चार] बंद।` };

const ko: Tongue = { name: 'Korean', own: '한국어', who: { L: '발사 관제', P: '추진', F: '비행 역학', R: '회수', T: '추적', C: '관제소', W: '승무원' }, text: `
n0 영.
n1 일.
n2 이.
n3 삼.
n4 사.
n5 오.
n6 육.
n7 칠.
n8 팔.
n9 구.
n10 십.
n11 십일.
n12 십이.
t60 발사 일 분 전.
t30 발사 삼십 초 전.
t20 발사 이십 초 전.
go 전 시스템 발사 준비 완료.
ign 엔진 점화.
lift 이륙!
tower 발사체가 발사대를 벗어났습니다.
pitch 발사체가 방향을 틀고 있습니다.
pwr 전력과 원격 측정 정상.
p1 [1=일]단 엔진 정상 연소 중.
pc 연소실 압력 정상.
traj 비행 궤적 정상.
track 발사체가 예정된 경로로 비행 중입니다.
mach 발사체가 음속을 돌파했습니다.
maxq 최대 동압 통과.
thrdn 엔진 추력을 줄입니다.
thrup 엔진 추력 최대.
solids 고체 부스터 정상 연소 중.
strap 부스터 분리 확인.
strap0 부스터 분리.
beco 부스터 엔진 정지.
core 중앙 엔진 정상 연소 중.
coreign 중앙 엔진 점화.
meco 주 엔진 정지.
c1 [1=일]단 엔진 정지.
b1 [1=일]단 연소 종료.
cc 중앙 엔진 정지.
sep 단 분리 확인.
sep0 단 분리.
s1 [1=일]단 분리 확인.
s2 [2=이]단 분리 확인.
s3 [3=삼]단 분리 확인.
i2 [2=이]단 엔진 점화.
i3 [3=삼]단 엔진 점화.
i4 [4=사]단 엔진 점화.
run2 [2=이]단 엔진 정상 작동 중.
c2 [2=이]단 엔진 정지.
b2 [2=이]단 연소 종료.
c3 [3=삼]단 엔진 정지.
b3 [3=삼]단 연소 종료.
c4 [4=사]단 엔진 정지.
fair 페어링 분리 확인.
fair0 페어링 분리.
les 비상 탈출 탑 분리.
space 고도 백 킬로미터. 발사체가 우주에 도달했습니다.
p2 상단 엔진 정상 연소 중.
term 최종 유도 단계.
cut 엔진 정지.
orbit 목표 궤도 진입.
burn 엔진 재점화 확인.
burnx 엔진 정지. 연소 정상.
tli 달을 향해 가속 중.
tlix 가속 완료. 달로 향합니다.
dep 위성 분리 확인.
wings 태양 전지판이 펼쳐졌습니다.
aos 신호 수신.
tlm 원격 측정 양호.
ok 모두 정상입니다.
bye 발사 성공입니다. 모두 축하합니다.
a5 고도 [5=오] 킬로미터.
a10 고도 [10=십] 킬로미터.
a20 고도 [20=이십] 킬로미터.
a30 고도 [30=삼십] 킬로미터.
a40 고도 [40=사십] 킬로미터.
a50 고도 [50=오십] 킬로미터.
a60 고도 [60=육십] 킬로미터.
a80 고도 [80=팔십] 킬로미터.
a120 고도 [120=백이십] 킬로미터.
a150 고도 [150=백오십] 킬로미터.
a200 고도 [200=이백] 킬로미터.
v2 속도 시속 [2,000=이천] 킬로미터.
v5 속도 시속 [5,000=오천] 킬로미터.
v10 속도 시속 [10,000=만] 킬로미터.
v15 속도 시속 [15,000=만오천] 킬로미터.
v20 속도 시속 [20,000=이만] 킬로미터.
v25 속도 시속 [25,000=이만오천] 킬로미터.
d100 비행 거리 [100=백] 킬로미터.
d500 비행 거리 [500=오백] 킬로미터.
d1000 비행 거리 [1,000=천] 킬로미터.
d2000 비행 거리 [2,000=이천] 킬로미터.
los 신호가 끊겼습니다.
gone 발사체를 잃었습니다.
fts 비행 종료 명령. 발사체가 파괴되었습니다.
ftsb 부스터 비행 종료 명령.
save 전 부서, 데이터를 저장하십시오.` };

const it: Tongue = { name: 'Italian', own: 'italiano', who: { L: 'Controllo lancio', P: 'Propulsione', F: 'Dinamica del volo', R: 'Recupero', T: 'Telemetria', C: 'Capcom', W: 'Equipaggio' }, text: `
n0 Zero.
n1 Uno.
n2 Due.
n3 Tre.
n4 Quattro.
n5 Cinque.
n6 Sei.
n7 Sette.
n8 Otto.
n9 Nove.
n10 Dieci.
n11 Undici.
n12 Dodici.
t60 Meno un minuto al lancio.
t30 Meno trenta secondi.
t20 Meno venti secondi.
go Tutte le stazioni pronte al lancio.
ign Accensione.
lift Decollo!
tower Il razzo ha superato la torre.
pitch Il razzo inizia la virata.
pwr Alimentazione e telemetria regolari.
p1 Propulsione del primo stadio regolare.
pc Pressione in camera regolare.
traj Traiettoria nominale.
track Il razzo segue la traiettoria prevista.
mach Il razzo è supersonico.
maxq Massima pressione dinamica.
thrdn Motori in riduzione di spinta.
thrup Motori di nuovo a piena spinta.
solids Propulsori a solido regolari.
strap Separazione dei booster confermata.
strap0 Separazione dei booster.
beco Spegnimento dei booster.
core Stadio centrale regolare.
coreign Accensione dello stadio centrale.
meco Spegnimento dei motori principali.
c1 Spegnimento del primo stadio.
b1 Primo stadio esaurito.
cc Spegnimento dello stadio centrale.
sep Separazione dello stadio confermata.
sep0 Separazione dello stadio.
s1 Separazione del primo stadio confermata.
s2 Separazione del secondo stadio confermata.
s3 Separazione del terzo stadio confermata.
i2 Accensione del secondo stadio.
i3 Accensione del terzo stadio.
i4 Accensione del quarto stadio.
run2 Il motore del secondo stadio è in funzione.
c2 Spegnimento del secondo stadio.
b2 Secondo stadio esaurito.
c3 Spegnimento del terzo stadio.
b3 Terzo stadio esaurito.
c4 Spegnimento del quarto stadio.
fair Separazione dell'ogiva confermata.
fair0 Separazione dell'ogiva.
les Distacco della torre di salvataggio.
space Cento chilometri. Il razzo è nello spazio.
p2 Propulsione dell'ultimo stadio regolare.
term Guida terminale.
cut Spegnimento del motore.
orbit Inserimento in orbita nominale.
burn Riaccensione del motore confermata.
burnx Spegnimento del motore. Spinta regolare.
tli Spinta verso la Luna in corso.
tlix Spinta completata. In viaggio verso la Luna.
dep Separazione del satellite confermata.
wings Pannelli solari aperti.
aos Acquisizione del segnale.
tlm Telemetria regolare.
ok Tutto procede bene.
bye Lancio completato. Congratulazioni a tutta la squadra.
a5 Quota [5=cinque] chilometri.
a10 Quota [10=dieci] chilometri.
a20 Quota [20=venti] chilometri.
a30 Quota [30=trenta] chilometri.
a40 Quota [40=quaranta] chilometri.
a50 Quota [50=cinquanta] chilometri.
a60 Quota [60=sessanta] chilometri.
a80 Quota [80=ottanta] chilometri.
a120 Quota [120=centoventi] chilometri.
a150 Quota [150=centocinquanta] chilometri.
a200 Quota [200=duecento] chilometri.
v2 Velocità [2.000=duemila] chilometri orari.
v5 Velocità [5.000=cinquemila] chilometri orari.
v10 Velocità [10.000=diecimila] chilometri orari.
v15 Velocità [15.000=quindicimila] chilometri orari.
v20 Velocità [20.000=ventimila] chilometri orari.
v25 Velocità [25.000=venticinquemila] chilometri orari.
d100 Distanza [100=cento] chilometri.
d500 Distanza [500=cinquecento] chilometri.
d1000 Distanza [1.000=mille] chilometri.
d2000 Distanza [2.000=duemila] chilometri.
los Perdita del segnale.
gone Abbiamo perso il razzo.
fts Volo interrotto. Il razzo è distrutto.
ftsb Volo interrotto per il booster.
save A tutte le stazioni, salvate i dati.` };

const pt: Tongue = { name: 'Portuguese', own: 'português', who: { L: 'Controle de lançamento', P: 'Propulsão', F: 'Dinâmica de voo', R: 'Recuperação', T: 'Rastreio', C: 'Capcom', W: 'Tripulação' }, text: `
n0 Zero.
n1 Um.
n2 Dois.
n3 Três.
n4 Quatro.
n5 Cinco.
n6 Seis.
n7 Sete.
n8 Oito.
n9 Nove.
n10 Dez.
n11 Onze.
n12 Doze.
t60 Menos um minuto para o lançamento.
t30 Menos trinta segundos.
t20 Menos vinte segundos.
go Todas as estações prontas para o lançamento.
ign Ignição.
lift Decolagem!
tower O foguete passou pela torre.
pitch O foguete começa a inclinar.
pwr Energia e telemetria normais.
p1 Propulsão do primeiro estágio normal.
pc Pressão na câmara normal.
traj Trajetória normal.
track O foguete segue a trajetória prevista.
mach O foguete está supersônico.
maxq Pressão dinâmica máxima.
thrdn Motores reduzindo a força.
thrup Motores de volta à força total.
solids Propulsores sólidos queimando bem.
strap Separação dos propulsores confirmada.
strap0 Separação dos propulsores.
beco Corte dos propulsores.
core Estágio central queimando normalmente.
coreign Ignição do estágio central.
meco Corte dos motores principais.
c1 Corte do primeiro estágio.
b1 Fim de queima do primeiro estágio.
cc Corte do estágio central.
sep Separação de estágio confirmada.
sep0 Separação de estágio.
s1 Separação do primeiro estágio confirmada.
s2 Separação do segundo estágio confirmada.
s3 Separação do terceiro estágio confirmada.
i2 Ignição do segundo estágio.
i3 Ignição do terceiro estágio.
i4 Ignição do quarto estágio.
run2 O motor do segundo estágio está funcionando.
c2 Corte do segundo estágio.
b2 Fim de queima do segundo estágio.
c3 Corte do terceiro estágio.
b3 Fim de queima do terceiro estágio.
c4 Corte do quarto estágio.
fair Separação da coifa confirmada.
fair0 Separação da coifa.
les Torre de escape ejetada.
space Cem quilômetros. O foguete está no espaço.
p2 Propulsão do estágio superior normal.
term Guiagem terminal.
cut Corte do motor.
orbit Entrada em órbita confirmada.
burn Motor religado.
burnx Corte do motor. Boa queima.
tli Aceleração rumo à Lua.
tlix Aceleração completa. A caminho da Lua.
dep Separação do satélite confirmada.
wings Painéis solares abertos.
aos Sinal adquirido.
tlm Telemetria estável.
ok Tudo corre bem.
bye Lançamento concluído. Parabéns a toda a equipe.
a5 Altitude [5=cinco] quilômetros.
a10 Altitude [10=dez] quilômetros.
a20 Altitude [20=vinte] quilômetros.
a30 Altitude [30=trinta] quilômetros.
a40 Altitude [40=quarenta] quilômetros.
a50 Altitude [50=cinquenta] quilômetros.
a60 Altitude [60=sessenta] quilômetros.
a80 Altitude [80=oitenta] quilômetros.
a120 Altitude [120=cento e vinte] quilômetros.
a150 Altitude [150=cento e cinquenta] quilômetros.
a200 Altitude [200=duzentos] quilômetros.
v2 Velocidade [2.000=dois mil] quilômetros por hora.
v5 Velocidade [5.000=cinco mil] quilômetros por hora.
v10 Velocidade [10.000=dez mil] quilômetros por hora.
v15 Velocidade [15.000=quinze mil] quilômetros por hora.
v20 Velocidade [20.000=vinte mil] quilômetros por hora.
v25 Velocidade [25.000=vinte e cinco mil] quilômetros por hora.
d100 Distância [100=cem] quilômetros.
d500 Distância [500=quinhentos] quilômetros.
d1000 Distância [1.000=mil] quilômetros.
d2000 Distância [2.000=dois mil] quilômetros.
los Perda de sinal.
gone Perdemos o foguete.
fts Voo interrompido. O foguete foi destruído.
ftsb Voo do propulsor interrompido.
save Todas as estações, salvem seus dados.` };

const fa: Tongue = { name: 'Persian', own: 'فارسی', rtl: true, who: { L: 'مرکز پرتاب', P: 'پیشرانش', F: 'دینامیک پرواز', R: 'بازیابی', T: 'ردیابی', C: 'کنترل', W: 'سرنشینان' }, text: `
n0 صفر.
n1 یک.
n2 دو.
n3 سه.
n4 چهار.
n5 پنج.
n6 شش.
n7 هفت.
n8 هشت.
n9 نه.
n10 ده.
n11 یازده.
n12 دوازده.
t60 یک دقیقه تا پرتاب.
t30 سی ثانیه تا پرتاب.
t20 بیست ثانیه تا پرتاب.
go همه بخش‌ها آماده پرتاب هستند.
ign موتور روشن شد.
lift پرتاب!
tower موشک از سکو جدا شد.
pitch موشک در حال چرخش است.
pwr برق و تله‌متری عادی است.
p1 موتور مرحله اول عادی است.
pc فشار موتور عادی است.
traj مسیر پرواز عادی است.
track موشک در مسیر درست است.
mach موشک از سرعت صوت گذشت.
maxq بیشترین فشار هوا.
thrdn نیروی موتورها کم می‌شود.
thrup موتورها با تمام نیرو کار می‌کنند.
solids بوسترهای سوخت جامد عادی هستند.
strap جدا شدن بوسترها تایید شد.
strap0 بوسترها جدا شدند.
beco خاموش شدن بوسترها.
core مرحله مرکزی عادی است.
coreign مرحله مرکزی روشن شد.
meco خاموش شدن موتور اصلی.
c1 خاموش شدن مرحله اول.
b1 سوخت مرحله اول تمام شد.
cc خاموش شدن مرحله مرکزی.
sep جدا شدن مرحله تایید شد.
sep0 مرحله جدا شد.
s1 جدا شدن مرحله اول تایید شد.
s2 جدا شدن مرحله دوم تایید شد.
s3 جدا شدن مرحله سوم تایید شد.
i2 مرحله دوم روشن شد.
i3 مرحله سوم روشن شد.
i4 مرحله چهارم روشن شد.
run2 موتور مرحله دوم کار می‌کند.
c2 خاموش شدن مرحله دوم.
b2 سوخت مرحله دوم تمام شد.
c3 خاموش شدن مرحله سوم.
b3 سوخت مرحله سوم تمام شد.
c4 خاموش شدن مرحله چهارم.
fair جدا شدن محافظ ماهواره تایید شد.
fair0 محافظ ماهواره جدا شد.
les برج نجات جدا شد.
space صد کیلومتر. موشک در فضا است.
p2 موتور مرحله آخر عادی است.
term هدایت پایانی.
cut موتور خاموش شد.
orbit ورود به مدار تایید شد.
burn موتور دوباره روشن شد.
burnx موتور خاموش شد. کارکرد خوب بود.
tli حرکت به سوی ماه آغاز شد.
tlix شتاب‌گیری تمام شد. در راه ماه هستیم.
dep جدا شدن ماهواره تایید شد.
wings صفحه‌های خورشیدی باز شدند.
aos سیگنال دریافت شد.
tlm تله‌متری پایدار است.
ok همه چیز خوب است.
bye پرتاب کامل شد. به همه تبریک می‌گوییم.
a5 ارتفاع [۵=پنج] کیلومتر.
a10 ارتفاع [۱۰=ده] کیلومتر.
a20 ارتفاع [۲۰=بیست] کیلومتر.
a30 ارتفاع [۳۰=سی] کیلومتر.
a40 ارتفاع [۴۰=چهل] کیلومتر.
a50 ارتفاع [۵۰=پنجاه] کیلومتر.
a60 ارتفاع [۶۰=شصت] کیلومتر.
a80 ارتفاع [۸۰=هشتاد] کیلومتر.
a120 ارتفاع [۱۲۰=صد و بیست] کیلومتر.
a150 ارتفاع [۱۵۰=صد و پنجاه] کیلومتر.
a200 ارتفاع [۲۰۰=دویست] کیلومتر.
v2 سرعت [۲٬۰۰۰=دو هزار] کیلومتر در ساعت.
v5 سرعت [۵٬۰۰۰=پنج هزار] کیلومتر در ساعت.
v10 سرعت [۱۰٬۰۰۰=ده هزار] کیلومتر در ساعت.
v15 سرعت [۱۵٬۰۰۰=پانزده هزار] کیلومتر در ساعت.
v20 سرعت [۲۰٬۰۰۰=بیست هزار] کیلومتر در ساعت.
v25 سرعت [۲۵٬۰۰۰=بیست و پنج هزار] کیلومتر در ساعت.
d100 فاصله [۱۰۰=صد] کیلومتر.
d500 فاصله [۵۰۰=پانصد] کیلومتر.
d1000 فاصله [۱٬۰۰۰=هزار] کیلومتر.
d2000 فاصله [۲٬۰۰۰=دو هزار] کیلومتر.
los سیگنال قطع شد.
gone موشک را از دست دادیم.
fts پایان پرواز. موشک نابود شد.
ftsb پایان پرواز بوستر.
save همه ایستگاه‌ها، داده‌ها را ذخیره کنید.` };

const he: Tongue = { name: 'Hebrew', own: 'עברית', rtl: true, who: { L: 'בקרת שיגור', P: 'הנעה', F: 'דינמיקת טיסה', R: 'חילוץ', T: 'מעקב', C: 'בקרה', W: 'צוות' }, text: `
n0 אפס.
n1 אחת.
n2 שתיים.
n3 שלוש.
n4 ארבע.
n5 חמש.
n6 שש.
n7 שבע.
n8 שמונה.
n9 תשע.
n10 עשר.
n11 אחת עשרה.
n12 שתים עשרה.
t60 דקה לשיגור.
t30 שלושים שניות לשיגור.
t20 עשרים שניות לשיגור.
go כל התחנות מוכנות לשיגור.
ign הצתת מנועים.
lift יש המראה!
tower הטיל עבר את המגדל.
pitch הטיל מתחיל לפנות.
pwr חשמל וטלמטריה תקינים.
p1 מנוע השלב הראשון תקין.
pc לחץ המנוע תקין.
traj המסלול תקין.
track הטיל על המסלול המתוכנן.
mach הטיל עבר את מהירות הקול.
maxq לחץ אוויר מרבי.
thrdn המנועים מורידים כוח.
thrup המנועים בכוח מלא.
solids המאיצים תקינים.
strap הפרדת המאיצים אושרה.
strap0 הפרדת המאיצים.
beco כיבוי המאיצים.
core השלב המרכזי תקין.
coreign הצתת השלב המרכזי.
meco כיבוי המנוע הראשי.
c1 כיבוי השלב הראשון.
b1 השלב הראשון סיים לבעור.
cc כיבוי השלב המרכזי.
sep הפרדת השלב אושרה.
sep0 הפרדת השלב.
s1 הפרדת השלב הראשון אושרה.
s2 הפרדת השלב השני אושרה.
s3 הפרדת השלב השלישי אושרה.
i2 הצתת השלב השני.
i3 הצתת השלב השלישי.
i4 הצתת השלב הרביעי.
run2 מנוע השלב השני פועל.
c2 כיבוי השלב השני.
b2 השלב השני סיים לבעור.
c3 כיבוי השלב השלישי.
b3 השלב השלישי סיים לבעור.
c4 כיבוי השלב הרביעי.
fair הפרדת החרטום אושרה.
fair0 הפרדת החרטום.
les מגדל המילוט הופרד.
space מאה קילומטר. הטיל בחלל.
p2 מנוע השלב העליון תקין.
term הנחיה סופית.
cut כיבוי המנוע.
orbit כניסה למסלול אושרה.
burn המנוע הוצת מחדש.
burnx כיבוי המנוע. בעירה טובה.
tli מאיצים אל הירח.
tlix ההאצה הושלמה. בדרך אל הירח.
dep הפרדת הלוויין אושרה.
wings לוחות השמש נפתחו.
aos האות נקלט.
tlm הטלמטריה יציבה.
ok הכול תקין.
bye השיגור הושלם. ברכות לכולם.
a5 גובה [5=חמישה] קילומטר.
a10 גובה [10=עשרה] קילומטר.
a20 גובה [20=עשרים] קילומטר.
a30 גובה [30=שלושים] קילומטר.
a40 גובה [40=ארבעים] קילומטר.
a50 גובה [50=חמישים] קילומטר.
a60 גובה [60=שישים] קילומטר.
a80 גובה [80=שמונים] קילומטר.
a120 גובה [120=מאה ועשרים] קילומטר.
a150 גובה [150=מאה וחמישים] קילומטר.
a200 גובה [200=מאתיים] קילומטר.
v2 מהירות [2,000=אלפיים] קילומטר לשעה.
v5 מהירות [5,000=חמשת אלפים] קילומטר לשעה.
v10 מהירות [10,000=עשרת אלפים] קילומטר לשעה.
v15 מהירות [15,000=חמישה עשר אלף] קילומטר לשעה.
v20 מהירות [20,000=עשרים אלף] קילומטר לשעה.
v25 מהירות [25,000=עשרים וחמישה אלף] קילומטר לשעה.
d100 מרחק [100=מאה] קילומטר.
d500 מרחק [500=חמש מאות] קילומטר.
d1000 מרחק [1,000=אלף] קילומטר.
d2000 מרחק [2,000=אלפיים] קילומטר.
los האות אבד.
gone איבדנו את הטיל.
fts הטיסה הופסקה. הטיל הושמד.
ftsb טיסת המאיץ הופסקה.
save כל התחנות, שמרו את הנתונים.` };

export const TONGUES: Record<Lang, Tongue> = { ru, zh, fr, ja, hi, ko, it, pt, fa, he };
const read = (T: Tongue) => { const out: Record<string, Record<string, string>> = { '': {} }; let p = ''; for (const l of T.text.trim().split('\n')) { if (l[0] === '@') { out[p = l.slice(1)] = {}; continue; } const i = l.indexOf(' '); out[p][l.slice(0, i)] = l.slice(i + 1); } return out; };
const book = new Map<Lang, Record<string, Record<string, string>>>();
/** Every line of a language: under '' what all launches share, and under the name of an agency its own. */
export const linesOf = (l: Lang) => { let b = book.get(l); if (!b) book.set(l, b = read(TONGUES[l])); return b; };
/** `b.maxq` or `russia.s10` in that language: the file that it is recorded in, the name there, and the words. */
export function native(l: Lang, id: string): { pack: string; key: string; text: string } | null { const [p, key] = id.split('.'), own = p === 'a' || p === 'b' ? '' : p, text = linesOf(l)[own]?.[key]; return text ? { pack: own ? `${l}-${own}` : l, key, text: text.replace(/\[([^=\]]+)=[^\]]+\]/g, '$1') } : null; }
/** The files a language needs for a flight, besides the shared one. */
export const packsOf = (l: Lang, packs: string[]) => packs.map(p => p === 'a' || p === 'b' ? l : `${l}-${p}`);
const ROOM: Record<string, Lang> = { russia: 'ru', china: 'zh', europe: 'fr', japan: 'ja', india: 'hi' }, LAND: Record<string, Lang> = { Russia: 'ru', Kazakhstan: 'ru', China: 'zh', 'French Guiana': 'fr', Algeria: 'fr', Japan: 'ja', India: 'hi', 'South Korea': 'ko', 'North Korea': 'ko', Kenya: 'it', Brazil: 'pt', Iran: 'fa', Israel: 'he' };
/** What a control room speaks: the rocket's own people where it has them, otherwise the language of the place it leaves from. Null is English. The range off Kenya was Italy's. */
export const tongueOf = (house: string, country: string): Lang | null => ROOM[house] ?? (house === 'plain' ? LAND[country] ?? null : null);
