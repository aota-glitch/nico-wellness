<?php
/**
 * nico access shortcode.
 *
 * WPCode settings:
 * - Code Type: PHP Snippet
 * - Location: Run Everywhere
 * - Status: Active
 *
 * Shortcode:
 * [nico_access]
 */

add_shortcode( 'nico_access', function () {
	ob_start();
	?>
	<section class="nico-access" aria-label="診療時間・アクセス">
		<h2>診療時間・アクセス</h2>
		<p class="nico-access__sub">ACCESS</p>
		<div class="nico-access__grid">
			<div>
				<table>
					<thead>
						<tr><th>診療時間</th><th>月</th><th>火</th><th>水</th><th>木</th><th>金</th><th>土</th><th>日</th></tr>
					</thead>
					<tbody>
						<tr><td>9:00 - 13:00</td><td>●</td><td>●</td><td>●</td><td>×</td><td>●</td><td>●</td><td>×</td></tr>
						<tr><td>14:30 - 18:30</td><td>●</td><td>●</td><td>●</td><td>×</td><td>●</td><td>●</td><td>×</td></tr>
					</tbody>
				</table>
				<p class="nico-access__closed">休診日｜木・日・祝日</p>
				<div class="nico-access__buttons">
					<a class="nico-access__button nico-access__button--line" href="https://line.me/R/ti/p/@047sjzak" rel="noopener">LINEで医師に相談する</a>
					<a class="nico-access__button nico-access__button--web" href="https://desk.doctorbook-cs.jp/web/81/reservations/add" rel="noopener">WEBから予約する</a>
				</div>
				<div class="nico-access__tel">03-5422-8241</div>
			</div>
			<div>
				<div class="nico-access__map">
					<iframe loading="lazy" src="https://www.google.com/maps?q=%E6%9D%B1%E4%BA%AC%E9%83%BD%E6%B8%8B%E8%B0%B7%E5%8C%BA%E6%81%B5%E6%AF%94%E5%AF%BF2%E4%B8%81%E7%9B%AE36-13&output=embed"></iframe>
				</div>
				<p class="nico-access__address">〒150-0013<br>東京都渋谷区恵比寿2丁目36-13 広尾MTRビル 1F<br>JR山手線 恵比寿駅 徒歩12分<br>東京メトロ日比谷線 広尾駅 徒歩7分</p>
			</div>
		</div>
	</section>
	<?php
	return ob_get_clean();
} );
