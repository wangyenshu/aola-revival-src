package mmo.tasknpc
{
   /**
    * REVIVAL: free talks (showNpcPanelFreely) that no surviving table keeps, written down word for word from
    * 4399's walkthrough videos.
    *
    * 小飞象 (341), 哈哈泡泡街's 爱捉迷藏的小飞象 (scene/hubblebubblestreet2, LittleElephant, 缤纷泡泡节 of
    * June 2011): "child_ready", his two lines and the two answers of 捕捉小飞象-小猪 (video_49873; the first
    * answer is the room's "child_begin"). "child_notime" (five games played today) is in no video: his first
    * line, without the game.
    */
   public class VideoTalks
   {
      public static const FREE:XML = <talks>
            <t k="child_ready">
               <config>
                  <context npcId="341" str="一二三四五六七，我的朋友在哪里？在这里，在这里，我的朋友在这里！"/>
                  <context npcId="341" str="嗨，我们正在玩捉迷藏呢，你要是能找到我的话，我就跟你玩哦，你要不要参加？">
                     <choice str="要啊要啊，大家一起来捉迷藏吧。" action="child_begin"/>
                     <choice str="嗯，还是下次再来吧，谢谢你邀请我。"/>
                  </context>
               </config>
            </t>
            <t k="child_notime">
               <config>
                  <context npcId="341" str="一二三四五六七，我的朋友在哪里？在这里，在这里，我的朋友在这里！"/>
               </config>
            </t>
         </talks>;
   }
}
