package mmo.user.login
{
   import flash.display.GradientType;
   import flash.display.Shape;
   import flash.display.Sprite;
   import flash.events.KeyboardEvent;
   import flash.events.MouseEvent;
   import flash.filters.DropShadowFilter;
   import flash.filters.GlowFilter;
   import flash.geom.Matrix;
   import flash.text.TextField;
   import flash.ui.Keyboard;
   import mmo.revival.RUI;

   /**
    * REVIVAL. 新建奥拉, before the game: the 奥拉's 形象 (我的形象, as the 2013 user/selectavatar:
    * the 酷蓝 boy and the 粉雪 girl; LookView) and its name. 单机模式 (server null,
    * from 选择奥拉): a new 奥拉 of this page (web/start.js "create"); 联机模式 (from the start
    * screen): of the shared server, with its password written twice (web/start.js "register":
    * /__api/register). done({server, name, pass}) once it is made, back() on 返回.
    */
   public class NewAolaScreen extends Sprite
   {
      private static const CW:int = 168;
      private static const CH:int = 232;
      private static const GAP:int = 48;
      /** The panel of the fields. */
      private static const PW:int = 560;
      private static const PASS_MIN:int = 6;
      private static const PASS_MAX:int = 32;
      /** The cards' colours, top and bottom: blue and pink, as the 2013 screen's. */
      private static const COLOURS:Array = [[0xA8E4FF, 0x2F86DA], [0xFFCDE8, 0xE565A9]];

      private var server:String;
      private var done:Function;
      private var back:Function;
      private var look:int = 0;
      private var cards:Array = [];
      private var serverIn:TextField;
      private var nameIn:TextField;
      private var passIn:TextField;
      private var pass2In:TextField;
      private var msg:TextField;
      private var go:Sprite;
      private var busy:Boolean;

      public function NewAolaScreen(server:String, done:Function, back:Function)
      {
         super();
         this.server = server;
         this.done = done;
         this.back = back;
         addChild(StartPage.backdrop());
         var ret:Sprite = RUI.button("返回", function():void { if (!busy) back(); }, 80, 30, 0x8FE3FF, 0x1E8FE0, "newBack");
         ret.x = 28;
         ret.y = 30;
         addChild(ret);
         var t:TextField = StartPage.title("新建奥拉", 30);
         t.x = (960 - t.width) / 2;
         t.y = 26;
         addChild(t);
         var n:int = LookView.LOOKS.length;
         var x0:int = (960 - n * CW - (n - 1) * GAP) / 2;
         var lt:TextField = StartPage.title("我的形象", 18);
         lt.x = x0;
         lt.y = 76;
         addChild(lt);
         for (var i:int = 0; i < n; i++)
         {
            var c:Sprite = card(i);
            c.x = x0 + i * (CW + GAP);
            c.y = 106;
            addChild(c);
            cards.push(c);
         }
         pick(0);

         var online:Boolean = server != null;
         var part:Sprite = new Sprite();
         part.x = (960 - PW) / 2;
         part.y = online ? 348 : 356;
         addChild(part);
         var pw:int = PW;
         var ph:int = online ? 156 : 62;
         var m:Matrix = new Matrix();
         m.createGradientBox(pw, ph, Math.PI / 2);
         part.graphics.lineStyle(3, 0x8CC8EF);
         part.graphics.beginGradientFill(GradientType.LINEAR, [0xF4FBFF, 0xC8E7FA], [1, 1], [0, 255], m);
         part.graphics.drawRoundRect(0, 0, pw, ph, 30, 30);
         part.graphics.endFill();
         part.filters = [new DropShadowFilter(4, 90, 0, 0.35, 12, 12)];
         if (online)
         {
            serverIn = field(part, "服务器地址", server, 28, 12, 64, "new_server");
            nameIn = field(part, "奥拉的名字", "", 292, 12, 12, "new_name");
            passIn = field(part, "密码", "", 28, 58, PASS_MAX, "new_pass");
            passIn.displayAsPassword = true;
            pass2In = field(part, "再输一次密码", "", 292, 58, PASS_MAX, "new_pass2");
            pass2In.displayAsPassword = true;
            go = RUI.button("完  成", submit, 180, 36, 0xFFD56A, 0xF08A12, "newGo");
            go.x = (pw - 180) / 2;
            go.y = 110;
         }
         else
         {
            var nl:TextField = RUI.text(14, 0x12406F, true);
            nl.text = "奥拉的名字";
            nl.x = 40;
            nl.y = 21;
            part.addChild(nl);
            nameIn = RUI.input(220, "", null, 12, "new_name");
            nameIn.x = 136;
            nameIn.y = 20;
            part.addChild(nameIn);
            go = RUI.button("完  成", submit, 150, 36, 0xFFD56A, 0xF08A12, "newGo");
            go.x = pw - 40 - 150;
            go.y = 13;
         }
         part.addChild(go);
         msg = StartPage.centred(14, 0xFFFFFF, false, 900);
         msg.filters = [new DropShadowFilter(1, 90, 0x072A5E, 1, 2, 2, 2)];
         msg.name = "newMsg";
         msg.x = 30;
         msg.y = part.y + ph + 10;
         msg.height = 24;
         addChild(msg);

         // Enter: 完成; Esc: 返回.
         addEventListener(KeyboardEvent.KEY_DOWN, function(e:KeyboardEvent):void
         {
            e.stopPropagation();
            if (e.keyCode == Keyboard.ENTER) submit();
            else if (e.keyCode == Keyboard.ESCAPE && !busy) back();
         });
      }

      /** The first field to write in (联机模式: the address when there is none yet). */
      public function focus():void
      {
         if (stage != null) stage.focus = serverIn != null && !trim(serverIn.text) ? serverIn : nameIn;
      }

      private function card(i:int):Sprite
      {
         var c:Sprite = new Sprite();
         c.name = "look" + i;
         c.buttonMode = true;
         var m:Matrix = new Matrix();
         m.createGradientBox(CW, CH, Math.PI / 2);
         c.graphics.lineStyle(4, 0xFFFFFF);
         c.graphics.beginGradientFill(GradientType.LINEAR, COLOURS[i], [1, 1], [0, 255], m);
         c.graphics.drawRoundRect(0, 0, CW, CH, 26, 26);
         c.graphics.endFill();
         var shine:Shape = new Shape();
         shine.graphics.beginFill(0xFFFFFF, 0.18);
         shine.graphics.drawEllipse(-30, -40, CW + 20, CH * 0.55);
         shine.graphics.endFill();
         var mask:Shape = new Shape();
         mask.graphics.beginFill(0);
         mask.graphics.drawRoundRect(2, 2, CW - 4, CH - 4, 24, 24);
         mask.graphics.endFill();
         shine.mask = mask;
         c.addChild(mask);
         c.addChild(shine);
         var v:LookView = new LookView(i, CW - 24, CH - 22);
         v.x = 12;
         v.y = 8;
         v.mouseEnabled = v.mouseChildren = false;
         c.addChild(v);
         var tick:Shape = new Shape();
         tick.name = "tick";
         tick.graphics.lineStyle(3, 0xFFFFFF);
         tick.graphics.beginFill(0x3DBE2A);
         tick.graphics.drawCircle(0, 0, 17);
         tick.graphics.endFill();
         tick.graphics.lineStyle(5, 0xFFFFFF);
         tick.graphics.moveTo(-8, 0);
         tick.graphics.lineTo(-2, 7);
         tick.graphics.lineTo(9, -7);
         tick.x = CW - 20;
         tick.y = CH - 20;
         tick.filters = [new DropShadowFilter(2, 90, 0, 0.4, 4, 4)];
         c.addChild(tick);
         c.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void { if (!busy) pick(i); });
         return c;
      }

      private function pick(i:int):void
      {
         look = i;
         for (var k:int = 0; k < cards.length; k++)
         {
            var c:Sprite = cards[k];
            c.getChildByName("tick").visible = k == i;
            c.filters = k == i ? [new GlowFilter(0xFFF27A, 1, 14, 14, 3), new DropShadowFilter(4, 90, 0, 0.35, 12, 12)]
                               : [new DropShadowFilter(4, 90, 0, 0.35, 12, 12)];
            c.alpha = k == i ? 1 : 0.85;
         }
      }

      private function field(part:Sprite, label:String, value:String, x:int, y:int, max:int, name:String):TextField
      {
         var l:TextField = RUI.text(12, 0x12406F, true);
         l.text = label;
         l.x = x;
         l.y = y;
         part.addChild(l);
         var t:TextField = RUI.input(236, value, null, max, name);
         t.x = x;
         t.y = y + 18;
         part.addChild(t);
         return t;
      }

      private function say(text:String, ok:Boolean = false):void
      {
         msg.textColor = ok ? 0xFFFFFF : 0xFFD0C4;
         msg.text = text || "";
      }

      private function submit():void
      {
         if (busy) return;
         var name:String = trim(nameIn.text);
         if (server != null)
         {
            var address:String = trim(serverIn.text);
            var pass:String = passIn.text;
            if (!address) { say("请填写服务器地址。"); return; }
            if (!name) { say("请输入奥拉的名字。"); return; }
            if (pass.length < PASS_MIN) { say("密码最少" + PASS_MIN + "个字。"); return; }
            if (pass != pass2In.text) { say("两次输入的密码不一样。"); return; }
            wait(true);
            StartPage.ask("register", { server: address, name: name, pass: pass, look: look }, function(r:Object):void
            {
               wait(false);
               if (r.error) { say(String(r.error)); return; }
               done({ server: address, name: name, pass: pass });
            });
            return;
         }
         if (!name) { say("请输入奥拉的名字。"); return; }
         wait(true);
         StartPage.ask("create", { name: name, look: look }, function(r:Object):void
         {
            wait(false);
            if (r.error) { say(String(r.error)); return; }
            done({ server: null, name: name, pass: "" });
         });
      }

      private function wait(on:Boolean):void
      {
         busy = on;
         go.alpha = on ? 0.6 : 1;
         if (on) say("正在新建……", true);
      }

      private static function trim(s:String):String
      {
         return String(s || "").replace(/^\s+|\s+$/g, "");
      }
   }
}
