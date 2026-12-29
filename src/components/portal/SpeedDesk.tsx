import { cityName, fastest, lastOn, latencyText, nodeName, placeName, sameNode, speedText, type Speed, type SpeedRow, type SpeedStep } from './speed';
import { dateTime } from './text';
import { Badge, Card, Table, useLang, type Column } from './ui';

/** Speed tests of the VPN. No requests in here. */
export default function SpeedDesk({ data, step, test }: { data: Speed; step?: SpeedStep; test: () => void }) {
  const { lang, t } = useLang();
  const { node, left, limits, nodes, tests, team } = data;
  const place = placeName(data.place, t);
  const direct = lastOn(tests, null);
  const vpn = tests.find(row => row.node);
  const best = fastest(data);
  const steps: Record<SpeedStep, string> = { latency: t('正在测延迟…', 'Testing latency…'), down: t('正在测下载…', 'Testing download…'), up: t('正在测上传…', 'Testing upload…') };
  const numbers: Column<SpeedRow>[] = [
    { name: t('延迟', 'Latency'), number: true, cell: row => latencyText(row.latencyMs, t) },
    { name: t('下载', 'Download'), number: true, cell: row => speedText(row.downMbps, t) },
    { name: t('上传', 'Upload'), number: true, cell: row => speedText(row.upMbps, t) },
  ];
  const side = (title: string, row: SpeedRow | undefined, missing: string) => (
    <div className="mp-speed-side">
      <h3>{title}</h3>
      {row ? <>
        <dl>{numbers.map(({ name, cell }) => <div key={name}><dt>{name}</dt><dd>{cell(row)}</dd></div>)}</dl>
        <p className="mp-small">{row.node ? nodeName(row.node, lang) : cityName(row, lang)}<br />{dateTime(row.at, lang)}</p>
      </> : <p>{missing}</p>}
    </div>
  );
  return (
    <div className="mp-grid">
      <Card wide title={t('现在的连接', 'Your connection now')}>
        <p className="mp-speed-now"><Badge good={Boolean(node)}>{nodeName(node, lang)}</Badge></p>
        {!node && <p className="mp-small">{t('已经连上 VPN 还显示这个？那是 VPN 客户端没让这个网站走 VPN，多半是设成了只代理部分网站。', 'Connected but still seeing this? Your VPN app is not sending this website through the VPN, usually because it is set to cover only some sites.')}</p>}
        <button type="button" className="mp-button mp-main" disabled={Boolean(step) || !left} onClick={test}>{step ? steps[step] : t('测速', 'Test speed')}</button>
        <p role="status" className="mp-small">{left ? t(`今天还能测 ${left} 次，两次之间隔 ${limits.everySeconds} 秒。`, `${left} ${left === 1 ? 'test' : 'tests'} left today, ${limits.everySeconds} seconds apart.`) : t('今天的次数用完了，明天再来。', 'No tests left today. Come back tomorrow.')}</p>
        <p>{t(`测的是你到测速点的速度，测速点在${place}。它不等于你打开某个网站的速度，网站在别的地方，结果会不一样。`, `This is the speed between you and our test point in ${place}. It is not the speed of any particular website; one hosted elsewhere can be faster or slower.`)}</p>
        <p>{t(`每次最多用 ${limits.megabytes} MB 流量。连着 VPN 测，会算进 VPN 流量；用手机网络，会算进你的手机流量。`, `Each test uses up to ${limits.megabytes} MB. On the VPN it counts towards the VPN data, and on a phone network towards your phone data.`)}</p>
      </Card>
      <Card wide title={t('连 VPN 和不连 VPN', 'With and without the VPN')}>
        <div className="mp-speed-pair">
          {side(t('不连 VPN', 'Without the VPN'), direct, t('还没测过。先断开 VPN，再点“测速”。', 'Not tested yet. Disconnect the VPN, then choose Test speed.'))}
          {side(t('连着 VPN', 'With the VPN'), vpn, t('还没测过。先连上公司的 VPN，再点“测速”。', 'Not tested yet. Connect to the company VPN, then choose Test speed.'))}
        </div>
      </Card>
      <Card wide title={t('各地区节点', 'Servers by region')}>
        {nodes.length ? <Table label={t('各地区节点', 'Servers by region')} rows={nodes} id={one => one.kind + one.region} columns={[
          { name: t('节点', 'Server'), cell: one => <><b>{nodeName(one, lang)}</b>{sameNode(one, best) && <> <Badge good>{t('下载最快', 'Fastest download')}</Badge></>}{sameNode(one, node) && <small>{t('现在用的', 'In use now')}</small>}</> },
          ...numbers.map(({ name, cell }): Column<typeof nodes[number]> => ({ name, number: true, cell: one => { const row = lastOn(tests, one); return row ? cell(row) : '—'; } })),
          { name: t('你上次测', 'Your last test'), cell: one => { const row = lastOn(tests, one); return row ? dateTime(row.at, lang) : t('没测过', 'Not tested'); } },
        ]} /> : <p>{t('现在没有开放的节点。', 'No servers are open right now.')}</p>}
        <p className="mp-small">{t('网页没办法直接测到 VPN 节点的延迟，所以没连过的节点显示“没测过”，我们不估算。连上哪个节点再测，这里就有哪个节点的结果。最近 30 天测过两个以上，会标出下载最快的那个。', 'A web page cannot measure the latency to a VPN server directly, so servers you have not connected to show as not tested; we do not estimate. Connect to a server and test, and its result appears here. Once you have tested two or more in the last 30 days, the one with the fastest download is marked.')}</p>
      </Card>
      {tests.length > 0 && <Card wide title={t('我的测速记录', 'My results')}>
        <Table label={t('我的测速记录', 'My results')} rows={tests} id={row => row.id} columns={[
          { name: t('时间', 'Time'), cell: row => dateTime(row.at, lang) }, { name: t('连接', 'Connection'), cell: row => nodeName(row.node, lang) }, ...numbers, { name: t('城市', 'City'), cell: row => cityName(row, lang) },
        ]} />
      </Card>}
      {team && <Card wide title={t('员工最近的结果', 'Latest results of your employees')}>
        {team.length ? <Table label={t('员工最近的结果', 'Latest results of your employees')} rows={team} id={row => row.id} columns={[
          { name: t('员工', 'Employee'), cell: row => <b>{row.name ?? t('已删除的员工', 'Deleted employee')}</b> }, { name: t('连接', 'Connection'), cell: row => nodeName(row.node, lang) },
          ...numbers as Column<typeof team[number]>[], { name: t('城市', 'City'), cell: row => cityName(row, lang) }, { name: t('时间', 'Time'), cell: row => dateTime(row.at, lang) },
        ]} /> : <p>{t('还没有人测过。', 'Nobody has tested yet.')}</p>}
      </Card>}
      <Card wide title={t('记录什么', 'What is recorded')}>
        <p>{t('只有自己点了“测速”才会测。我们保存时间、节点、延迟和速度；没连公司 VPN 时，还会按 IP 推算所在城市，可能不准。结果里不存 IP，我们也不读取设备定位。公司管理员能看到每个人在每个节点上最近一次的结果。记录保留 12 个月。', 'A test only runs when you start it. We keep the time, the server, the latency and the speeds. Without the company VPN we also keep the city that your IP address points to, which can be wrong. The result does not include your IP address, and we do not read your device location. Administrators of your company can see each person’s latest result on each server. Results are kept for 12 months.')}</p>
      </Card>
    </div>
  );
}
